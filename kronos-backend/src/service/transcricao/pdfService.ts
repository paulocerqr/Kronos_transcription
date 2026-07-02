import PDFDocument from 'pdfkit';
import { Transcricao } from '../../models/Transcricao';

export class PDFService {
  /**
   * Gera PDF e retorna como Buffer para download direto
   */
  async gerarPDFBuffer(transcricao: Transcricao): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        const doc: any = new PDFDocument({
          margins: {
            top: 50,
            bottom: 50,
            left: 50,
            right: 50
          },
          size: 'A4'
        });

        const buffers: any[] = [];

        doc.on('data', (chunk: any) => buffers.push(chunk));
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(buffers);
          resolve(pdfBuffer);
        });

        doc.on('error', (err: any) => reject(err));

        doc
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('Transcrição de Áudio - Kronos', { align: 'center' })
          .moveDown(0.5);

        doc
          .strokeColor('#333333')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(545, doc.y)
          .stroke()
          .moveDown(1);

        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .fillColor('#333333')
          .text('Informações da Transcrição', { underline: true })
          .moveDown(0.5);

        doc
          .font('Helvetica')
          .fontSize(10)
          .text(`ID da Transcrição: ${transcricao.idTranscricao}`)
          .text(`ID do Áudio: ${transcricao.idAudio}`)
          .text(`Data de Processamento: ${new Date(transcricao.dataProcessamento).toLocaleString('pt-BR')}`)
          .moveDown(0.5);

        if (transcricao.temDiarizacao) {
          doc
            .font('Helvetica-Bold')
            .text(`Possui Identificação de Interlocutores: Sim`)
            .font('Helvetica')
            .text(`Número de Interlocutores: ${transcricao.numeroInterlocutores || 'Não especificado'}`)
            .moveDown(0.5);
        }

        if (transcricao.sumario) {
          doc
            .font('Helvetica-Bold')
            .text('Sumário:', { underline: true })
            .moveDown(0.3)
            .font('Helvetica')
            .fontSize(10)
            .text(transcricao.sumario, {
              align: 'justify'
            })
            .moveDown(1);
        }

        doc
          .strokeColor('#333333')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(545, doc.y)
          .stroke()
          .moveDown(1);

        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Transcrição Completa', { underline: true })
          .moveDown(0.5);

        const textoParaExibir = transcricao.temDiarizacao && transcricao.textoComInterlocutores
          ? transcricao.textoComInterlocutores
          : transcricao.textoTranscricao;

        doc
          .font('Helvetica')
          .fontSize(10)
          .text(textoParaExibir, {
            align: 'justify',
            lineGap: 2
          });

        const pages = doc.bufferedPageRange();
        for (let i = pages.start; i < (pages.start + pages.count); i++) {
          doc.switchToPage(i);
          
          doc
            .fontSize(8)
            .font('Helvetica')
            .text(
              `Página ${i - pages.start + 1} de ${pages.count}`,
              50,
              doc.page.height - 30,
              { align: 'center' }
            );

          doc
            .strokeColor('#CCCCCC')
            .lineWidth(0.5)
            .moveTo(50, doc.page.height - 35)
            .lineTo(545, doc.page.height - 35)
            .stroke();
        }

        doc.end();

      } catch (error) {
        console.error('❌ Erro ao criar PDF buffer:', error);
        reject(error);
      }
    });
  }

}

export const pdfService = new PDFService();
