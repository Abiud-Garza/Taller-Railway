<?php
ini_set('display_errors', 0);
error_reporting(0);
header("Content-Type: application/json; charset=utf-8");
session_start();
require_once "config/Database.php";

if (!isset($_SESSION['rol'])) {
    http_response_code(401);
    die(json_encode(["error" => "No autorizado"]));
}

header("Content-Type: application/json");

$rol  = $_SESSION['rol'];
$db   = new Database();
$conn = $db->conectar();

// GET → todos pueden ver el historial
if ($_SERVER['REQUEST_METHOD'] == "GET") {
    $stmt = $conn->prepare("
        SELECT 
            id_orden,
            fecha,
            Id_cliente AS id_cliente,
            Id_vehiculo AS id_vehiculo,
            estatus,
            total
        FROM orden_servicio
        WHERE estatus = 'completada'
        ORDER BY fecha DESC
    ");

    $stmt->execute();
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
}
?>
