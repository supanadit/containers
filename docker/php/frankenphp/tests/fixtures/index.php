<?php
header('Content-Type: application/json');
$wanted = ['mysqli', 'pdo_mysql', 'pdo_pgsql', 'pgsql', 'gd', 'intl', 'zip', 'gmp', 'pcntl', 'sockets', 'redis', 'memcached', 'imagick', 'apcu', 'igbinary', 'Zend OPcache'];
$loaded = [];
foreach ($wanted as $ext) {
    $loaded[$ext] = extension_loaded($ext);
}
echo json_encode([
    'php_version' => PHP_VERSION,
    'zts' => PHP_ZTS === 1,
    'sapi' => PHP_SAPI,
    'memory_limit' => ini_get('memory_limit'),
    'extensions' => $loaded,
]);
