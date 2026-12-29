<?php
$port = (int) (getenv('SWOOLE_PORT') ?: 8081);
$server = new Swoole\Http\Server('0.0.0.0', $port);
$server->set([
    'worker_num' => 2,
    'enable_coroutine' => true,
]);

$wanted = ['swoole', 'mysqli', 'pdo_mysql', 'pdo_pgsql', 'pgsql', 'gd', 'intl', 'zip', 'gmp', 'pcntl', 'sockets', 'redis', 'memcached', 'imagick', 'apcu', 'igbinary', 'Zend OPcache'];

$server->on('request', static function ($request, $response) use ($wanted) {
    $ext = [];
    foreach ($wanted as $e) {
        $ext[$e] = extension_loaded($e);
    }
    $response->header('Content-Type', 'application/json');
    $response->end(json_encode([
        'php_version' => PHP_VERSION,
        'swoole_version' => swoole_version(),
        'memory_limit' => ini_get('memory_limit'),
        'extensions' => $ext,
    ]));
});

$server->start();
