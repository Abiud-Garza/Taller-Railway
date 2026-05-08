<?php
ini_set('display_errors', 0);
error_reporting(0);
header("Content-Type: application/json; charset=utf-8");
session_start();
require_once "config/Database.php";

// 🔐 Verificar sesión
if (!isset($_SESSION['rol'])) {
    http_response_code(401);
    echo json_encode(["error" => "No autorizado"]);
    exit;
}

$rol = $_SESSION['rol'];

$db = new Database();
$conn = $db->conectar();


// 🟢 GET → TODOS pueden ver
if ($_SERVER['REQUEST_METHOD'] == "GET") {
    $stmt = $conn->prepare("SELECT * FROM cliente");
    $stmt->execute();
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
}


// 🟡 POST → admin y editor
if ($_SERVER['REQUEST_METHOD'] == "POST") {
    if ($rol == "consultor") {
        http_response_code(403);
        echo json_encode(["error" => "No autorizado"]);
        exit;
    }

    $data = json_decode(file_get_contents("php://input"));
    if (!$data || !isset($data->nombre) || !isset($data->telefono)) {
        http_response_code(400);
        echo json_encode(["error" => "Datos incompletos"]);
        exit;
    }

    $stmt = $conn->prepare(
        "INSERT INTO cliente(nombre, telefono) VALUES (?, ?)"
    );

    $stmt->execute([$data->nombre, $data->telefono]);

    echo json_encode(["mensaje" => "Cliente agregado"]);
}


// 🟡 PUT → admin y editor
if ($_SERVER['REQUEST_METHOD'] == "PUT") {
    if ($rol == "consultor") {
        http_response_code(403);
        echo json_encode(["error" => "No autorizado"]);
        exit;
    }

    $data = json_decode(file_get_contents("php://input"));
    if (!$data || !isset($data->id) || !isset($data->nombre) || !isset($data->telefono)) {
        http_response_code(400);
        echo json_encode(["error" => "Datos incompletos"]);
        exit;
    }

    $stmt = $conn->prepare(
        "UPDATE cliente SET nombre=?, telefono=? WHERE id_cliente=?"
    );

    $stmt->execute([$data->nombre, $data->telefono, $data->id]);

    echo json_encode(["mensaje" => "Cliente actualizado"]);
}


// 🔴 DELETE → SOLO admin
if ($_SERVER['REQUEST_METHOD'] == "DELETE") {
    if ($rol != "admin") {
        http_response_code(403);
        echo json_encode(["error" => "Solo el administrador puede eliminar"]);
        exit;
    }

    $data = json_decode(file_get_contents("php://input"));
    if (!$data || !isset($data->id)) {
        http_response_code(400);
        echo json_encode(["error" => "ID requerido"]);
        exit;
    }

    $stmt = $conn->prepare(
        "DELETE FROM cliente WHERE id_cliente=?"
    );

    $stmt->execute([$data->id]);

    echo json_encode(["mensaje" => "Cliente eliminado"]);
}