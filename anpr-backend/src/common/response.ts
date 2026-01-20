export class ApiResponse {
  static success(data: any, message = 'OK') {
    return {
      success: true,
      message,
      data,
    };
  }

  static error(message = 'Error interno del servidor', status = 500) {
    return {
      success: false,
      status,
      message,
    };
  }

  static notFound(message = 'Recurso no encontrado') {
    return {
      success: false,
      status: 404,
      message,
    };
  }

  static badRequest(message = 'Solicitud incorrecta') {
    return {
      success: false,
      status: 400,
      message,
    };
  }
}
