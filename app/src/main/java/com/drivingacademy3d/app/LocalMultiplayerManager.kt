package com.drivingacademy3d.app

import android.content.Context
import android.net.wifi.WifiManager
import android.util.Base64
import android.util.Log
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketException
import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.util.Collections
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class LocalMultiplayerManager(context: Context) {
    companion object {
        private const val TAG = "DrivingAcademyLAN"
        private const val DISCOVERY_PORT = 8765
        private const val WEB_SOCKET_PORT = 8766
        private const val MAX_MESSAGE_BYTES = 16_384
    }

    private val appContext = context.applicationContext
    private val wifi = appContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    private val multicastLock = wifi.createMulticastLock("DrivingAcademyDiscovery").apply {
        setReferenceCounted(false)
    }
    private val running = AtomicBoolean(false)
    private val workers: ExecutorService = Executors.newCachedThreadPool()
    private val clients = Collections.synchronizedSet(mutableSetOf<Socket>())
    @Volatile private var roomCode: String? = null
    @Volatile private var serverSocket: ServerSocket? = null
    @Volatile private var discoverySocket: DatagramSocket? = null

    fun joinRoom(code: String, callback: (String?, Int, String?) -> Unit) {
        if (!code.matches(Regex("\\d{4}"))) {
            callback(null, WEB_SOCKET_PORT, "Enter a four-digit room code.")
            return
        }
        if (!appContext.getSystemService(android.net.ConnectivityManager::class.java)
                .activeNetworkInfo?.isConnectedOrConnecting.orFalse()) {
            callback(null, WEB_SOCKET_PORT, "Connect both devices to the same Wi-Fi or hotspot.")
            return
        }
        leaveRoom()
        roomCode = code
        running.set(true)
        try {
            if (!multicastLock.isHeld) multicastLock.acquire()
        } catch (exception: SecurityException) {
            running.set(false)
            callback(null, WEB_SOCKET_PORT, "Local network discovery permission was denied.")
            return
        }
        workers.execute {
            try {
                discoverOrHost(code, callback)
            } catch (exception: Exception) {
                Log.e(TAG, "Unable to join room", exception)
                callback(null, WEB_SOCKET_PORT, "Could not discover this room on the local network.")
            }
        }
    }

    private fun discoverOrHost(code: String, callback: (String?, Int, String?) -> Unit) {
        var host = findRoom(code, 1_500)
        if (!running.get()) return
        if (host == null) {
            host = if (startHost()) "127.0.0.1" else findRoom(code, 2_500)
        }
        if (!running.get()) return
        if (host == null) throw IllegalStateException("Room discovery timed out while another device was hosting.")
        callback(host, WEB_SOCKET_PORT, null)
    }

    private fun findRoom(code: String, timeoutMs: Long): String? {
        val socket = DatagramSocket(null).apply {
            reuseAddress = true
            broadcast = true
            soTimeout = 500
        }
        var host: String? = null
        try {
            val request = "DRIVE3D|LOOKUP|$code".toByteArray(StandardCharsets.UTF_8)
            val broadcast = InetAddress.getByName("255.255.255.255")
            val deadline = System.currentTimeMillis() + timeoutMs
            while (running.get() && System.currentTimeMillis() < deadline && host == null) {
                socket.send(DatagramPacket(request, request.size, broadcast, DISCOVERY_PORT))
                val bytes = ByteArray(128)
                try {
                    val packet = DatagramPacket(bytes, bytes.size)
                    socket.receive(packet)
                    val response = String(packet.data, 0, packet.length, StandardCharsets.UTF_8)
                    val parts = response.split('|')
                    if (parts.size == 4 && parts[0] == "DRIVE3D" &&
                        parts[1] == "HERE" && parts[2] == code) {
                        host = parts[3]
                    }
                } catch (_: java.net.SocketTimeoutException) {
                    // Retry briefly so a room started at the same time can be discovered.
                }
            }
        } finally {
            socket.close()
        }
        return host
    }

    private fun startHost(): Boolean {
        if (serverSocket != null) return true
        val server = try {
            ServerSocket(WEB_SOCKET_PORT, 32, InetAddress.getByName("0.0.0.0"))
        } catch (exception: java.net.BindException) {
            Log.i(TAG, "Another device is hosting the room")
            return false
        }
        serverSocket = server
        workers.execute {
            try {
                while (running.get()) {
                    val client = server.accept()
                    workers.execute { serveClient(client) }
                }
            } catch (exception: SocketException) {
                if (running.get()) Log.e(TAG, "WebSocket listener stopped", exception)
            } catch (exception: Exception) {
                if (running.get()) Log.e(TAG, "WebSocket listener failed", exception)
            }
        }
        workers.execute { advertiseRoom() }
        return true
    }

    private fun advertiseRoom() {
        val socket = DatagramSocket(null).apply {
            reuseAddress = true
            broadcast = true
            soTimeout = 500
            bind(java.net.InetSocketAddress(DISCOVERY_PORT))
        }
        discoverySocket = socket
        try {
            while (running.get() && roomCode != null) {
                val buffer = ByteArray(128)
                val packet = DatagramPacket(buffer, buffer.size)
                try {
                    socket.receive(packet)
                } catch (_: java.net.SocketTimeoutException) {
                    continue
                }
                val query = String(packet.data, 0, packet.length, StandardCharsets.UTF_8).split('|')
                if (query.size == 3 && query[0] == "DRIVE3D" &&
                    query[1] == "LOOKUP" && query[2] == roomCode) {
                    val response = "DRIVE3D|HERE|${roomCode}|${localIpv4Address()}"
                        .toByteArray(StandardCharsets.UTF_8)
                    socket.send(DatagramPacket(response, response.size, packet.address, packet.port))
                }
            }
        } catch (exception: SocketException) {
            if (running.get()) Log.e(TAG, "Room discovery stopped", exception)
        } catch (exception: Exception) {
            if (running.get()) Log.e(TAG, "Room advertisement failed", exception)
        } finally {
            socket.close()
            if (discoverySocket === socket) discoverySocket = null
        }
    }

    private fun localIpv4Address(): String {
        val address = wifi.connectionInfo.ipAddress
        return listOf(0, 8, 16, 24).joinToString(".") { ((address shr it) and 0xff).toString() }
    }

    private fun serveClient(socket: Socket) {
        try {
            socket.tcpNoDelay = true
            val input = BufferedInputStream(socket.getInputStream())
            val output = BufferedOutputStream(socket.getOutputStream())
            val headers = readHeaders(input)
            val key = headers.lineSequence()
                .firstOrNull { it.startsWith("Sec-WebSocket-Key:", ignoreCase = true) }
                ?.substringAfter(':')?.trim() ?: throw IllegalArgumentException("Missing WebSocket key")
            val accept = Base64.encodeToString(
                MessageDigest.getInstance("SHA-1")
                    .digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").toByteArray()),
                Base64.NO_WRAP
            )
            output.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n" +
                "Connection: Upgrade\r\nSec-WebSocket-Accept: $accept\r\n\r\n")
                .toByteArray(StandardCharsets.US_ASCII))
            output.flush()
            clients.add(socket)
            while (running.get() && !socket.isClosed) {
                val message = readFrame(input) ?: break
                if (message.length > MAX_MESSAGE_BYTES) break
                if (message.contains("\"room\":\"${roomCode}\"")) broadcast(message)
            }
        } catch (exception: Exception) {
            if (running.get()) Log.d(TAG, "WebSocket client disconnected: ${exception.message}")
        } finally {
            clients.remove(socket)
            try { socket.close() } catch (_: Exception) { }
        }
    }

    private fun readHeaders(input: BufferedInputStream): String {
        val bytes = ByteArrayOutputStream()
        var match = 0
        while (bytes.size() < 8_192) {
            val value = input.read()
            if (value < 0) throw SocketException("Client closed during handshake")
            bytes.write(value)
            match = when {
                match == 0 && value == 13 -> 1
                match == 1 && value == 10 -> 2
                match == 2 && value == 13 -> 3
                match == 3 && value == 10 -> 4
                value == 13 -> 1
                else -> 0
            }
            if (match == 4) return bytes.toString(StandardCharsets.US_ASCII.name())
        }
        throw IllegalArgumentException("WebSocket handshake too large")
    }

    private fun readFrame(input: BufferedInputStream): String? {
        val first = input.read()
        if (first < 0) return null
        val second = input.read()
        if (second < 0) return null
        val opcode = first and 0x0f
        if (opcode == 8) return null
        var length = (second and 0x7f).toLong()
        if (length == 126L) length = ((input.read() shl 8) or input.read()).toLong()
        else if (length == 127L) {
            val size = ByteArray(8)
            if (input.read(size) != size.size) return null
            length = ByteBuffer.wrap(size).long
        }
        if (length < 0 || length > MAX_MESSAGE_BYTES) throw IllegalArgumentException("Frame too large")
        val mask = if (second and 0x80 != 0) ByteArray(4).also { if (input.read(it) != it.size) return null } else null
        val payload = ByteArray(length.toInt())
        var offset = 0
        while (offset < payload.size) {
            val count = input.read(payload, offset, payload.size - offset)
            if (count < 0) return null
            offset += count
        }
        if (mask != null) for (index in payload.indices) payload[index] = (payload[index].toInt() xor mask[index % 4].toInt()).toByte()
        return String(payload, StandardCharsets.UTF_8)
    }

    private fun broadcast(message: String) {
        val frame = message.toByteArray(StandardCharsets.UTF_8)
        val header = ByteArrayOutputStream().apply {
            write(0x81)
            when {
                frame.size < 126 -> write(frame.size)
                frame.size <= 65_535 -> { write(126); write(frame.size shr 8); write(frame.size) }
                else -> return
            }
        }.toByteArray()
        val packet = header + frame
        synchronized(clients) {
            clients.toList().forEach { client ->
                try {
                    val output = BufferedOutputStream(client.getOutputStream())
                    output.write(packet)
                    output.flush()
                } catch (_: Exception) {
                    clients.remove(client)
                    try { client.close() } catch (_: Exception) { }
                }
            }
        }
    }

    fun leaveRoom() {
        running.set(false)
        roomCode = null
        try { serverSocket?.close() } catch (_: Exception) { }
        serverSocket = null
        try { discoverySocket?.close() } catch (_: Exception) { }
        discoverySocket = null
        synchronized(clients) {
            clients.forEach { try { it.close() } catch (_: Exception) { } }
            clients.clear()
        }
        if (multicastLock.isHeld) multicastLock.release()
    }

    fun stop() {
        leaveRoom()
        workers.shutdownNow()
    }

    private fun Boolean?.orFalse() = this == true
}
