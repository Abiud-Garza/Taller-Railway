<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
header("Content-Type: application/json; charset=utf-8");
session_start();
require_once "config/Database.php";

if (!isset($_SESSION['rol'])) {
    http_response_code(401);
    echo json_encode(["error" => "No autorizado"]);
    exit;
}

$db = new Database();
$conn = $db->conectar();

try {
    $stmt = $conn->prepare("SELECT id_servicio, descripcion, costo FROM servicio ORDER BY id_servicio ASC");
    $stmt->execute();

    $datos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($datos)) {
        echo json_encode(["error" => "No hay servicios en la base de datos"]);
    } else {
        echo json_encode($datos);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}