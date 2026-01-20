from flask import Flask, jsonify
from flask_cors import CORS
import threading
import time
import requests

from ocr.ocr_service import rtsp_reader, read_plate_realtime, is_running

BACKEND_URL = "http://localhost:4000/access/check"
OCR_INTERVAL_SECONDS = 3

app = Flask(__name__)
CORS(app)

last_plate_sent = None
last_sent_time = 0


# =========================
# HEALTH CHECK (OBLIGATORIO)
# =========================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "service": "ANPR OCR Service",
        "status": "ok",
        "camera_connected": bool(is_running)
    }), 200


# =========================
# OCR ENDPOINT
# =========================
@app.route("/ocr", methods=["GET"])
def ocr():
    global last_plate_sent, last_sent_time

    result = read_plate_realtime(draw_debug=False)

    # RESPUESTA BASE (NUNCA ROMPE FRONT)
    response = {
        "vehicle_detected": False,
        "mode": result.get("mode", "UNKNOWN"),
        "type": result.get("type", "NONE"),
        "plate": None,
        "confidence": 0,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
    }

    # Nada detectado
    if not result.get("vehicle_detected", False):
        return jsonify(response)

    # Algo detectado (texto / objeto parecido a placa)
    response["vehicle_detected"] = True

    if result.get("type") == "POSIBLE_PLACA":
        response["type"] = "POSIBLE_PLACA"
        return jsonify(response)

    # Placa válida
    if result.get("type") == "PLACA_VALIDA":
        plate = result.get("plate")
        confidence = result.get("confidence", 0)

        response.update({
            "type": "PLACA_VALIDA",
            "plate": plate,
            "confidence": confidence
        })

        now = time.time()

        # Evitar reenvíos repetidos
        if plate == last_plate_sent and (now - last_sent_time) < OCR_INTERVAL_SECONDS:
            return jsonify(response)

        payload = {
            "plate": plate,
            "confidence": confidence
        }

        try:
            requests.post(BACKEND_URL, json=payload, timeout=3)
        except Exception as e:
            print("❌ Error enviando a backend:", e)

        last_plate_sent = plate
        last_sent_time = now

        return jsonify(response)

    return jsonify(response)


# =========================
# MAIN
# =========================
if __name__ == "__main__":
    # RTSP se inicia UNA SOLA VEZ
    threading.Thread(target=rtsp_reader, daemon=True).start()
    print("📡 RTSP thread iniciado")
    print("🚀 ANPR OCR INICIADO")

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False,
        use_reloader=False
    )
