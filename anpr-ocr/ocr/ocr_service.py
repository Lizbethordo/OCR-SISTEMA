import cv2
import easyocr
import re
import numpy as np
import threading
import time

# =========================
# CONFIGURACIÓN
# =========================
RTSP_URL = "rtsp://admin:Espoch_2026@192.168.101.14:554/stream1"

reader = easyocr.Reader(['en'], gpu=False)

# Placa Ecuador
PLATE_REGEX = re.compile(r'^[A-Z]{3}[0-9]{3,4}$')

latest_frame = None
lock = threading.Lock()

# ⚠️ IMPORTANTE: VARIABLE GLOBAL ÚNICA
is_running = False


# =========================
# RTSP THREAD (CORREGIDO)
# =========================
def rtsp_reader():
    global latest_frame, is_running

    print("📡 Intentando conectar a RTSP...")

    # ❗ SIN CAP_FFMPEG, SIN BACKEND FORZADO
    cap = cv2.VideoCapture(RTSP_URL)

    if not cap.isOpened():
        print("❌ No se pudo abrir RTSP (OpenCV)")
        is_running = False
        return

    is_running = True
    print("✅ RTSP conectado correctamente (OpenCV)")

    while True:
        ret, frame = cap.read()
        if ret and frame is not None:
            with lock:
                latest_frame = frame
        else:
            print("⚠️ Frame perdido, reintentando...")
            time.sleep(0.05)


# =========================
# PREPROCESAMIENTO
# =========================
def preprocess_image(frame):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)

    return gray


# =========================
# OCR PRINCIPAL
# =========================
def read_plate_realtime(draw_debug=False):
    with lock:
        frame = latest_frame.copy() if latest_frame is not None else None

    response = {
        "vehicle_detected": False,
        "plate": None,
        "confidence": 0,
        "mode": "UNKNOWN",
        "type": "NONE"
    }

    if frame is None:
        return response

    # DÍA / NOCHE
    gray_test = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    response["mode"] = "DAY" if np.mean(gray_test) > 100 else "NIGHT"

    # REDIMENSIONAR
    h, w = frame.shape[:2]
    if w > 1280:
        frame = cv2.resize(frame, (1280, int(h * 1280 / w)))

    output = frame.copy()
    processed = preprocess_image(frame)

    results = reader.readtext(
        processed,
        allowlist='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        detail=1,
        paragraph=False
    )

    best_plate = None
    best_conf = 0

    for bbox, text, conf in results:
        cleaned = re.sub(r'[^A-Z0-9]', '', text.upper())

        if len(cleaned) < 3:
            continue

        response["vehicle_detected"] = True
        response["type"] = "POSIBLE_PLACA"

        pts = np.array(bbox, dtype=np.int32)
        x, y, w_box, h_box = cv2.boundingRect(pts)

        cv2.rectangle(
            output,
            (x, y),
            (x + w_box, y + h_box),
            (0, 255, 0),
            2
        )

        cv2.putText(
            output,
            cleaned,
            (x, y - 6),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (0, 255, 0),
            2
        )

        if PLATE_REGEX.match(cleaned):
            if conf > best_conf:
                best_conf = conf
                best_plate = cleaned

    if best_plate:
        response["plate"] = best_plate
        response["confidence"] = round(best_conf * 100, 2)
        response["type"] = "PLACA_VALIDA"

    if draw_debug:
        cv2.imshow("ANPR - Detección Académica", output)
        cv2.waitKey(1)

    return response


# =========================
# MAIN LOCAL (PRUEBAS)
# =========================
if __name__ == "__main__":
    threading.Thread(target=rtsp_reader, daemon=True).start()
    print("🚀 OCR ANPR iniciado")

    while True:
        print(read_plate_realtime(draw_debug=True))
        time.sleep(0.4)
