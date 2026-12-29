<?php
header('Content-Type: application/json');
$wanted = ['mysqli', 'pdo_mysql', 'pdo_pgsql', 'gd', 'intl', 'zip', 'redis', 'memcached', 'imagick', 'Zend OPcache'];
$loaded = [];
foreach ($wanted as $ext) {
    $loaded[$ext] = extension_loaded($ext);
}
echo json_encode([
    'php_version' => PHP_VERSION,
    'memory_limit' => ini_get('memory_limit'),
    'opcache_enable' => ini_get('opcache.enable'),
    'server_software' => $_SERVER['SERVER_SOFTWARE'] ?? '',
    'extensions' => $loaded,
]);
