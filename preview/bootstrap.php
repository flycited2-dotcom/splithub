<?php
// This file is used only by the isolated preview host.
$base = '/opt/splithub-preview/private';
$key = file_get_contents("$base/key");
$token = $_COOKIE['__Host-SplitPreview'] ?? '';
$id = substr($token, 0, 32);
if (!preg_match('/^[0-9a-f]{32}$/D', $id) || !hash_equals($id.hash_hmac('sha256', $id, $key), $token)) {
    if (basename($_SERVER['SCRIPT_FILENAME']) !== 'index.php') {
        http_response_code(403);
        exit;
    }
    $id = bin2hex(random_bytes(16));
    setcookie('__Host-SplitPreview', $id.hash_hmac('sha256', $id, $key), [
        'path'=>'/', 'secure'=>true, 'httponly'=>true, 'samesite'=>'Lax', 'expires'=>time()+604800
    ]);
}
$dir = "$base/state/$id";
if (!is_dir($dir) && !mkdir($dir, 0700) && !is_dir($dir)) exit;
session_name('SplitTest');
session_save_path($dir);
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
putenv("SPLITHUB_DB_PATH=$dir/test.sqlite");
putenv("SPLITHUB_CONFIG_PATH=$base/config.php");
