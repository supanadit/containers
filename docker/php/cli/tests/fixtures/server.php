<?php
// Minimal long-running PHP socket HTTP server fixture (mirrors ReactPHP/AMPHP worker lifecycle).
$server = stream_socket_server("tcp://0.0.0.0:8081", $errno, $errstr);
if (!$server) {
    fwrite(STDERR, "Failed to bind: $errstr ($errno)\n");
    exit(1);
}
if (function_exists('pcntl_async_signals')) {
    pcntl_async_signals(true);
    pcntl_signal(SIGTERM, static function () use ($server) {
        fclose($server);
        exit(0);
    });
}
$wanted = ['mysqli', 'pdo_mysql', 'pdo_pgsql', 'pgsql', 'gd', 'intl', 'zip', 'gmp', 'pcntl', 'sockets', 'redis', 'memcached', 'imagick', 'apcu', 'igbinary', 'Zend OPcache'];
while ($conn = @stream_socket_accept($server, -1)) {
    fread($conn, 4096);
    $ext = [];
    foreach ($wanted as $e) {
        $ext[$e] = extension_loaded($e);
    }
    $body = json_encode([
        'php_version' => PHP_VERSION,
        'memory_limit' => ini_get('memory_limit'),
        'extensions' => $ext,
    ]);
    $resp = "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: " . strlen($body) . "\r\nConnection: close\r\n\r\n" . $body;
    fwrite($conn, $resp);
    fclose($conn);
}
