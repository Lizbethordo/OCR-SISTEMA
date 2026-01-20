export class Utils {

  // Limpia la placa → quita espacios y mayúsculas
  static normalizePlate(plate: string): string {
    if (!plate) return '';
    return plate
      .toUpperCase()
      .replace(/\s+/g, '')
      .replace(/[^A-Z0-9-]/g, '');
  }

  // Valida formato general de placa ecuatoriana
  static isValidPlate(plate: string): boolean {
    const normalized = this.normalizePlate(plate);
    const regex = /^[A-Z]{3}-?[0-9]{3,4}$/;
    return regex.test(normalized);
  }

  // Valida cédula ecuatoriana
  static validateCI(ci: string): boolean {
    if (!ci || ci.length !== 10) return false;

    const province = parseInt(ci.substring(0, 2));
    if (province < 1 || province > 24) return false;

    const digits = ci.split('').map(Number);
    const check = digits.pop();

    const sum = digits.reduce((acc, value, index) => {
      if (index % 2 === 0) {
        let x = value * 2;
        if (x > 9) x -= 9;
        return acc + x;
      }
      return acc + value;
    }, 0);

    const computedCheck = (10 - (sum % 10)) % 10;
    return computedCheck === check;
  }

  // Limpieza básica de textos
  static cleanText(text: string): string {
    return text?.trim().replace(/\s+/g, ' ') || '';
  }

  // Formato de fecha yyyy-mm-dd hh:mm
  static now(): string {
    const d = new Date();
    return d.toISOString().slice(0, 19).replace('T', ' ');
  }
}
