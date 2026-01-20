import { Controller, Post, Body } from '@nestjs/common';
import { OcrService } from './ocr.service';
import { OcrPlateDto } from './dto/ocr-plate.dto';

@Controller('ocr')
export class OcrController {
  constructor(private readonly ocrService: OcrService) {}

  /**
   * 📷 Endpoint de simulación OCR
   * NO requiere autenticación
   */
  @Post('plate')
  processPlate(@Body() dto: OcrPlateDto) {
    return this.ocrService.processPlate(dto);
  }
}
