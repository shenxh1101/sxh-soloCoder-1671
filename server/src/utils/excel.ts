import ExcelJS from 'exceljs';
import { Response } from 'express';

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
  numFmt?: string;
}

export interface ExcelSheet {
  name: string;
  columns: ExcelColumn[];
  data: any[];
}

export const exportToExcel = async (
  res: Response,
  sheets: ExcelSheet[],
  filename: string
) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Dental Clinic PMS';
  workbook.created = new Date();

  sheets.forEach(sheet => {
    const worksheet = workbook.addWorksheet(sheet.name);
    
    worksheet.columns = sheet.columns.map(col => ({
      header: col.header,
      key: col.key,
      width: col.width || 15,
      style: {
        numFmt: col.numFmt
      }
    }));

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F7FF' }
    };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

    sheet.data.forEach((row, index) => {
      worksheet.addRow(row);
      const dataRow = worksheet.getRow(index + 2);
      dataRow.alignment = { vertical: 'middle' };
    });

    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.columns.length }
    };
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}.xlsx"`);

  await workbook.xlsx.write(res);
  res.end();
};
