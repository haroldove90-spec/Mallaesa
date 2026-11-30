import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

// Dimensiones de página Carta (Letter) en milímetros
const PAGE_W = 215.9;
const PAGE_H = 279.4;
const MARGIN_X = 18;
const CONTENT_W = PAGE_W - (MARGIN_X * 2); // 179.9 mm

export function generateUserManualPDF(): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    putOnlyUsedFonts: true
  });

  // Cargar logotipo en Base64
  const logoPath = path.resolve('public/mallaesalogo.png');
  let logoBase64 = '';
  if (fs.existsSync(logoPath)) {
    logoBase64 = 'data:image/png;base64,' + fs.readFileSync(logoPath).toString('base64');
  }

  // Paleta de Colores Corporativa
  const COLOR_PRIMARY = [15, 56, 42];     // Verde Bosque Profundo Mallaesa (#0F382A)
  const COLOR_SECONDARY = [5, 150, 105];  // Verde Esmeralda Accento (#059669)
  const COLOR_DARK = [30, 30, 30];        // Texto Principal Carbón
  const COLOR_MUTED = [100, 100, 100];    // Texto Secundario
  const COLOR_LIGHT_BG = [248, 249, 248]; // Fondo Suave de Tarjetas
  const COLOR_BORDER = [220, 222, 220];   // Bordes sutiles
  const COLOR_AMBER = [217, 119, 6];      // Consejos / Destacados

  const TOTAL_PAGES = 8;

  // Helper para Encabezado Común en páginas internas
  const drawPageHeader = (pageTitle: string, sectionBadge: string) => {
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', MARGIN_X, 10, 38, 12);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.text('MALLAESA S.A. DE C.V.', MARGIN_X + 42, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
    doc.text('Seguridad Perimetral • www.mallaesa.com', MARGIN_X + 42, 18.5);

    // Badge de sección a la derecha
    doc.setFillColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.roundedRect(PAGE_W - MARGIN_X - 48, 11, 48, 6.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text(sectionBadge.toUpperCase(), PAGE_W - MARGIN_X - 24, 15.5, { align: 'center' });

    // Línea separadora
    doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
    doc.setLineWidth(0.4);
    doc.line(MARGIN_X, 24, PAGE_W - MARGIN_X, 24);

    // Título de la página
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(pageTitle, MARGIN_X, 32);
  };

  // Helper para Pie de Página Común
  const drawPageFooter = (pageNum: number) => {
    const y = PAGE_H - 12;
    doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, y - 3, PAGE_W - MARGIN_X, y - 3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
    doc.text('Manual de Usuario MALLAESA • Guía para el Adulto Mayor y Operadores', MARGIN_X, y + 1);

    doc.setFont('helvetica', 'bold');
    doc.text(`Página ${pageNum} de ${TOTAL_PAGES}`, PAGE_W - MARGIN_X, y + 1, { align: 'right' });
  };

  // Helper para dibujar recuadros de paso a paso con letra grande
  const drawStepBox = (y: number, stepNum: number, title: string, description: string, tip?: string): number => {
    const boxX = MARGIN_X;
    const boxW = CONTENT_W;
    
    // Altura calculada según contenido
    const textLines = doc.splitTextToSize(description, boxW - 24);
    const tipLines = tip ? doc.splitTextToSize(`💡 Consejo de oro: ${tip}`, boxW - 24) : [];
    const boxH = 14 + (textLines.length * 4.8) + (tip ? (tipLines.length * 4.2 + 5) : 0);

    // Fondo y borde
    doc.setFillColor(COLOR_LIGHT_BG[0], COLOR_LIGHT_BG[1], COLOR_LIGHT_BG[2]);
    doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(boxX, y, boxW, boxH, 2, 2, 'FD');

    // Círculo con número del paso
    doc.setFillColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
    doc.circle(boxX + 9, y + 8, 4.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(String(stepNum), boxX + 9, y + 9.5, { align: 'center' });

    // Título del paso
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(title, boxX + 17, y + 9);

    // Descripción del paso (letra clara y legible para 70 años)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(50, 50, 50);
    doc.text(textLines, boxX + 17, y + 15);

    // Consejo opcional
    if (tip) {
      const tipY = y + 15 + (textLines.length * 4.8) + 1;
      doc.setFillColor(254, 243, 199); // Fondo ámbar muy suave
      doc.setDrawColor(245, 158, 11);
      doc.roundedRect(boxX + 16, tipY, boxW - 22, tipLines.length * 4.2 + 3, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(COLOR_AMBER[0], COLOR_AMBER[1], COLOR_AMBER[2]);
      doc.text(tipLines, boxX + 18, tipY + 4);
    }

    return y + boxH + 4; // Devuelve la siguiente coordenada Y
  };

  // =========================================================================
  // PÁGINA 1: PORTADA EJECUTIVA ELEGANTE Y VISUAL
  // =========================================================================
  // Banda decorativa superior
  doc.setFillColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.rect(0, 0, PAGE_W, 12, 'F');
  doc.setFillColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
  doc.rect(0, 12, PAGE_W, 2.5, 'F');

  // Logotipo de MALLAESA grande y nítido
  if (logoBase64) {
    doc.addImage(logoBase64, 'PNG', (PAGE_W - 95) / 2, 28, 95, 30);
  }

  // Títulos de portada
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
  doc.text('SISTEMA OFICIAL DE SEGURIDAD PERIMETRAL & GESTIÓN OPERATIVA', PAGE_W / 2, 68, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text('MANUAL DE USUARIO', PAGE_W / 2, 78, { align: 'center' });
  doc.text('PRÁCTICO Y SENCILLO', PAGE_W / 2, 88, { align: 'center' });

  // Cuadro distintivo de "Lectura Fácil para Adultos Mayores"
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
  doc.setLineWidth(0.6);
  doc.roundedRect(MARGIN_X + 10, 96, CONTENT_W - 20, 16, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('GUÍA PASO A PASO EXPLICADA CON LETRA GRANDE', PAGE_W / 2, 103, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text('Sin palabras técnicas difíciles • Diseñado para Don Eduardo Siller y Dirección General', PAGE_W / 2, 108.5, { align: 'center' });

  // Caja de bienvenida y contenido del manual
  doc.setFillColor(COLOR_LIGHT_BG[0], COLOR_LIGHT_BG[1], COLOR_LIGHT_BG[2]);
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.roundedRect(MARGIN_X, 118, CONTENT_W, 64, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text('¿QUÉ ENCONTRARÁ EN ESTE MANUAL?', MARGIN_X + 8, 126);

  const indexItems = [
    { num: '1', title: '¿Cómo empezar y no perderse en la pantalla?', desc: 'Dónde están los botones principales y cómo hacer la letra grande.' },
    { num: '2', title: 'Dirección General (Supervisión)', desc: 'Ver ganancias del mes, autorizar compras y lista de 1,260 productos.' },
    { num: '3', title: 'Cotizador de Cercos Perimetrales', desc: 'Calcular metros lineales, postes, mallas y mandar presupuesto por WhatsApp.' },
    { num: '4', title: 'Cobranza, Recibos Simples y Facturas', desc: 'Emitir comprobantes de las 3 sucursales (SLP, León, Monterrey).' },
    { num: '5', title: 'Instalación de Obras y Cuadrillas', desc: 'Control de cuadrillas de campo, fotos de avance y firma del cliente.' }
  ];

  let itemY = 132;
  indexItems.forEach(item => {
    doc.setFillColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
    doc.circle(MARGIN_X + 11, itemY + 2.5, 3.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(item.num, MARGIN_X + 11, itemY + 3.8, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(item.title + ':', MARGIN_X + 17, itemY + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
    doc.text(item.desc, MARGIN_X + 17, itemY + 7.5);

    itemY += 10.5;
  });

  // Directorio de las 3 Sucursales Oficiales en la portada
  doc.setFillColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.roundedRect(MARGIN_X, 188, CONTENT_W, 58, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DIRECTORIO OFICIAL DE SUCURSALES MALLAESA', PAGE_W / 2, 196, { align: 'center' });

  // 3 Columnas de Sucursales
  const colW = (CONTENT_W - 12) / 3;
  const sucursales = [
    {
      title: 'San Luis Potosí (Matriz)',
      addr: 'Fidel Briano 110, Col. Morales Campestre, C.P. 78154',
      tel: 'Tel: 4448337481',
      wa: 'WhatsApp: 4443339226'
    },
    {
      title: 'Sucursal León, Gto.',
      addr: 'Blvd. P. de la Presa #825, Valle Hermoso, C.P. 37108',
      tel: 'Zona Bajío & Obras',
      wa: 'WhatsApp: 4611718778'
    },
    {
      title: 'Sucursal Monterrey, N.L.',
      addr: 'Aarón Sáenz Garza #1900, Santa María, C.P. 64650',
      tel: 'Zona Norte & Industria',
      wa: 'WhatsApp: 8134060349'
    }
  ];

  sucursales.forEach((suc, idx) => {
    const colX = MARGIN_X + 4 + (idx * (colW + 2));
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(colX, 201, colW, 40, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.text(suc.title, colX + colW / 2, 206, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(70, 70, 70);
    const addrLines = doc.splitTextToSize(suc.addr, colW - 6);
    doc.text(addrLines, colX + 3, 211);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(suc.tel, colX + 3, 228);

    doc.setTextColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
    doc.text(suc.wa, colX + 3, 233);
  });

  // Pie de portada con sitio web oficial
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('Sitio Web Corporativo Oficial: www.mallaesa.com', PAGE_W / 2, 253, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('Atención comercial a todo México • 2026', PAGE_W / 2, 258, { align: 'center' });

  // =========================================================================
  // PÁGINA 2: GUÍA DE INICIO Y LOS 5 PASOS DEL NEGOCIO
  // =========================================================================
  doc.addPage();
  drawPageHeader('1. Guía de Inicio: ¿Cómo Funciona su Sistema?', 'Inicio Rápido');

  let curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP2 = doc.splitTextToSize(
    'Estimado Don Eduardo, este sistema fue hecho para que usted pueda tener todo el control de MALLAESA en sus manos de forma clara y sin enredos. El programa une a todo su equipo: lo que cotiza Ventas, lo autoriza usted, lo instala la cuadrilla y lo cobra la administración.',
    CONTENT_W
  );
  doc.text(introP2, MARGIN_X, curY);
  curY += introP2.length * 5 + 4;

  // Los 5 Pasos del Trabajo Diario
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('EL CICLO DE TRABAJO EN 5 PASOS FÁCILES:', MARGIN_X, curY);
  curY += 6;

  curY = drawStepBox(curY, 1, 'Paso 1: Llega una persona a pedir presupuesto', 'Un cliente pide cotización por llamada, WhatsApp o desde la página de internet www.mallaesa.com. Sus datos entran limpios y listos para atender.', 'No tiene que anotar en papeles que luego se pierden; todo queda registrado con fecha y hora.');
  curY = drawStepBox(curY, 2, 'Paso 2: Se calcula la cotización en 2 minutos', 'En el Cotizador solo pone los metros de largo y alto. El programa calcula en automático cuántos tubos, postes y rollos de malla se ocupan con su precio de venta.', 'La cotización ya desglosa el 50% de anticipo para pedírselo al cliente de forma formal.');
  curY = drawStepBox(curY, 3, 'Paso 3: El cliente aprueba y entrega su anticipo', 'El cliente firma la propuesta y entrega su anticipo. En ese momento se le imprime su Recibo Oficial con el membrete de su sucursal (San Luis Potosí, León o Monterrey).', 'Con el anticipo pagado, el sistema sabe que el trabajo es seguro y avisa a Operaciones.');
  curY = drawStepBox(curY, 4, 'Paso 4: Las cuadrillas van a instalar el cerco', 'Se genera la Orden de Trabajo para los instaladores. El almacén descuenta el material y los muchachos suben fotos diarias del avance de la obra.', 'Al terminar, el cliente firma con su dedo sobre la pantalla del celular que quedó satisfecho.');
  curY = drawStepBox(curY, 5, 'Paso 5: Cobro del finiquito y entrega de póliza', 'El cliente liquida el 50% restante y se le entrega su Póliza Oficial de Garantía sellada por 3 años. El dinero queda guardado en su reporte de utilidades.', 'Usted siempre sabrá en un segundo qué cliente ya liquidó y quién le debe todavía.');

  drawPageFooter(2);

  // =========================================================================
  // PÁGINA 3: ROL DIRECCIÓN GENERAL & GERENCIA (EDUARDO SILLER)
  // =========================================================================
  doc.addPage();
  drawPageHeader('2. Rol Dirección General (Eduardo Siller)', 'Dueño / Dirección');

  curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP3 = doc.splitTextToSize(
    'Este es su puesto de mando. Desde aquí usted supervisa el dinero que entra, autoriza descuentos que pidan sus vendedores, revisa los precios de sus 1,260 productos y vigila los horarios de sus trabajadores.',
    CONTENT_W
  );
  doc.text(introP3, MARGIN_X, curY);
  curY += introP3.length * 5 + 4;

  curY = drawStepBox(curY, 1, 'Dashboard Ejecutivo: Ver el dinero y ganancias', 'Al entrar verá 4 números grandes: Dinero Cobrado, Cotizaciones Hechas, Obras Activas y su Margen de Ganancia Real. Un semáforo le dice si la empresa va ganando lo planeado (meta: 36.5% de utilidad).', 'Si el semáforo está en verde, su negocio está ganando con números sanos.');
  curY = drawStepBox(curY, 2, 'Catálogo Maestro: Lista de 1,260 Productos Oficiales', 'Usted tiene organizados todos los materiales de la empresa en 7 pestañas: 1. Importación, 2. Tuberías y Láminas, 3. Malla Ciclónica, 4. Reja INDE, 5. Concertinas, 6. Herrajes y 7. Mallas Especiales. Escriba en el buscador para ver precios de costo y precios al público.', 'Para subir listas de Excel actualizadas, use el botón negro "Importar CSV".');
  curY = drawStepBox(curY, 3, 'Aprobaciones Clave: Dar visto bueno con un clic', 'Si un vendedor quiere dar un descuento mayor al permitido o un cliente pide un precio especial, a usted le saldrá un número rojo en pantalla. Con un solo clic en el botón verde puede decir "Aprobar" o en el botón rojo "Rechazar".', 'Nadie en la empresa puede regalar precio sin que usted primero lo autorice.');
  curY = drawStepBox(curY, 4, 'Órdenes de Compra (OC): Autorizar compras de acero', 'Revise los materiales que se necesitan comprar a las acereras para surtir las obras. Al autorizar la compra, el sistema avisa a almacén para recibir el material y a finanzas para programar el pago.', 'Al autorizar una orden, en automático se agenda la fecha de pago al proveedor.');
  curY = drawStepBox(curY, 5, 'Supervisión Laboral: Control de Ley 40 Horas', 'El sistema vigila que ningún trabajador pase del tope legal de 40 horas a la semana sin que usted sepa. Calcula en automático si se generaron horas extras para pagar su raya limpia y exacta.', 'Le ayuda a evitar multas de la Secretaría del Trabajo y demandas laborales.');

  drawPageFooter(3);

  // =========================================================================
  // PÁGINA 4: ROL COTIZADOR DE CERCOS PERIMETRALES
  // =========================================================================
  doc.addPage();
  drawPageHeader('3. Rol Cotizador: Presupuestos en 2 Minutos', 'Cotizador Oficial');

  curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP4 = doc.splitTextToSize(
    'El Cotizador Oficial es la herramienta más rápida para darle un precio exacto al cliente. No necesita hacer cuentas en libreta ni multiplicar a mano. Todo está programado con las fórmulas oficiales de MALLAESA.',
    CONTENT_W
  );
  doc.text(introP4, MARGIN_X, curY);
  curY += introP4.length * 5 + 4;

  curY = drawStepBox(curY, 1, 'Paso 1: Elija el tipo de cerco que el cliente quiere', 'Haga clic en la opción que el cliente busca: Malla ciclónica galvanizada, Malla verde con PVC, Reja de acero INDE, Alambre de púas o Concertina de seguridad.', 'Cada producto ya tiene cargado su costo de tubo, poste y tornillería.');
  curY = drawStepBox(curY, 2, 'Paso 2: Escriba los Metros de Largo y la Altura', 'Escriba cuántos metros mide el perímetro (por ejemplo: 80 metros) y la altura deseada (ejemplo: 2.00 metros). El sistema calculará al instante cuántos rollos y postes se necesitan.', 'Para una altura estándar se acostumbra poste de 48mm cada 3 metros.');
  curY = drawStepBox(curY, 3, 'Paso 3: Seleccione las condiciones del terreno', 'Indique si el terreno es tierra natural (para colar con cemento), concreto (para fijar con placa y taquetes) o si es barda de block. El sistema ajustará la cantidad de mano de obra y cemento.', 'Instalar sobre roca o concreto lleva un pequeño cargo extra por perforación.');
  curY = drawStepBox(curY, 4, 'Paso 4: Marque si llevará concertina o portón', 'Marque con una palomita si el cliente quiere espirales de concertina en la parte de arriba, alambre de púas o si necesita puerta para personas o portón para camionetas.', 'Puede indicar cuántas hojas tendrá el portón y el ancho en metros.');
  curY = drawStepBox(curY, 5, 'Paso 5: Presione "Generar Propuesta" e Imprima en PDF', 'Aparecerá en pantalla la cotización formal con el logotipo de MALLAESA, el desglose de materiales, el total en pesos y el anticipo del 50%. Presione "Imprimir / PDF" para entregársela al cliente o enviársela a su WhatsApp.', 'El cliente verá una hoja muy profesional que le dará confianza de contratar.');

  drawPageFooter(4);

  // =========================================================================
  // PÁGINA 5: ROL VENTAS & ATENCIÓN A CLIENTES (CRM)
  // =========================================================================
  doc.addPage();
  drawPageHeader('4. Rol Ventas & CRM: Atención a Clientes', 'Ventas & CRM');

  curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP5 = doc.splitTextToSize(
    'Este módulo es para que sus vendedores atiendan a las personas que llaman, mandan WhatsApp o dejan sus datos en la página de internet. Garantiza que ningún cliente se quede sin respuesta.',
    CONTENT_W
  );
  doc.text(introP5, MARGIN_X, curY);
  curY += introP5.length * 5 + 4;

  curY = drawStepBox(curY, 1, 'Bandeja de Cuestionarios: Clientes nuevos que entran', 'Aquí llegan en tiempo real las solicitudes de la página web www.mallaesa.com. Verá el nombre del interesado, su teléfono, en qué ciudad vive y cuántos metros de cerco necesita.', 'Las solicitudes nuevas tienen una etiqueta verde que dice "Nuevo".');
  curY = drawStepBox(curY, 2, 'Pasar al Cotizador con un solo clic', 'En lugar de volver a escribir el nombre y las medidas del cliente, el vendedor solo presiona el botón "Pasar a Cotizador Inteligente". Todo se llena solo y la cotización queda lista en segundos.', 'Esto le ahorra 15 minutos de trabajo a su vendedor por cada cliente.');
  curY = drawStepBox(curY, 3, 'El Tablero de Ventas (CRM): Saber cómo va cada cliente', 'Es una pantalla visual con 4 columnas: 1. Contacto Inicial -> 2. En Medición de Terreno -> 3. Cotización Enviada -> 4. Venta Ganada (Cerrada). Puede arrastrar la tarjeta conforme avance el trato.', 'Le permite ver a simple vista cuántos presupuestos están a punto de cerrarse.');
  curY = drawStepBox(curY, 4, 'Atención a Clientes y Solicitudes de Garantía', 'Si un cliente de una obra ya terminada tiene alguna duda o pide una revisión de su cerco, aquí se anota su reporte y se le da seguimiento hasta resolverlo.', 'Un cliente bien atendido siempre vuelve a recomendar a MALLAESA.');

  // Cuadro informativo
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
  doc.roundedRect(MARGIN_X, curY + 2, CONTENT_W, 26, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('REGLA DE ORO DE VENTAS EN MALLAESA:', MARGIN_X + 6, curY + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const reglaText = doc.splitTextToSize(
    'Todo cliente que llame o mande mensaje debe recibir su cotización formal en menos de 2 horas. Con el Cotizador Inteligente, su equipo tiene la ventaja de cotizar antes que la competencia.',
    CONTENT_W - 12
  );
  doc.text(reglaText, MARGIN_X + 6, curY + 15);

  drawPageFooter(5);

  // =========================================================================
  // PÁGINA 6: ROL OPERACIONES & INSTALACIÓN EN CAMPO
  // =========================================================================
  doc.addPage();
  drawPageHeader('5. Rol Operaciones: Obras, Cuadrillas y Almacén', 'Instalación en Campo');

  curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP6 = doc.splitTextToSize(
    'Aquí se controla el trabajo pesado: la salida de materiales de la bodega, la asignación de camionetas, las cuadrillas de instaladores y la entrega formal de la obra terminada.',
    CONTENT_W
  );
  doc.text(introP6, MARGIN_X, curY);
  curY += introP6.length * 5 + 4;

  curY = drawStepBox(curY, 1, 'Órdenes de Trabajo (OT): Mandar a la cuadrilla a la obra', 'Cada obra que ya pagó su anticipo aparece lista para programar. Asigne la cuadrilla responsable (ejemplo: Don Roberto y ayudantes) y la fecha de inicio.', 'La orden de trabajo incluye la dirección exacta del terreno y el teléfono del cliente.');
  curY = drawStepBox(curY, 2, 'Almacén e Inventario: Descuento automático de materiales', 'Al crear la Orden de Trabajo, el sistema descuenta de la bodega los rollos de malla, postes de 48mm, bultos de cemento y tornillos que se ocuparán. Nadie saca material sin orden.', 'Evita pérdidas de herramienta y materiales en el taller.');
  curY = drawStepBox(curY, 3, 'Avance Diario: Fotos del trabajo de la cuadrilla', 'Los instaladores pueden tomar fotos con su celular del avance diario (postes colados, tubos soldados, malla tensada). Las fotos se guardan en el expediente de la obra.', 'Usted puede ver desde su casa u oficina cómo va avanzando la obra en fotos reales.');
  curY = drawStepBox(curY, 4, 'Control de Vehículos: Gasolina y Kilometraje', 'Bitácora para anotar los kilómetros que marca la camioneta al salir y al regresar, junto con los litros de gasolina cargados.', 'Le ayuda a cuidar los motores de las camionetas y evitar gastos innecesarios de gasolina.');
  curY = drawStepBox(curY, 5, 'Bitácora y Firma en Pantalla: Entrega de la obra', 'Al terminar la instalación, el encargado le muestra la obra al cliente y le pide que firme con su dedo sobre la pantalla del celular o tableta en señal de satisfacción.', 'Con esta firma en mano, la administración tiene el permiso de cobrar el finiquito.');

  drawPageFooter(6);

  // =========================================================================
  // PÁGINA 7: ROL ADMINISTRACIÓN & FINANZAS (RECIBOS Y COBROS)
  // =========================================================================
  doc.addPage();
  drawPageHeader('6. Rol Administración: Recibos, Cobros y SAT', 'Administración');

  curY = 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const introP7 = doc.splitTextToSize(
    'La administración se encarga de que todo el dinero esté en orden: cobrar anticipos, dar recibos formales a clientes particulares, emitir facturas del SAT y pagar a los proveedores.',
    CONTENT_W
  );
  doc.text(introP7, MARGIN_X, curY);
  curY += introP7.length * 5 + 4;

  curY = drawStepBox(curY, 1, 'Emitir Recibos Simples (Sin Factura) en 3 Pasos', 'Para clientes particulares que no ocupan factura: 1. Presione "Emitir Nuevo Recibo". 2. Elija la sucursal (San Luis Potosí, León o Monterrey). 3. Escriba el monto que pagó. El sistema calcula en automático cuánto le queda debiendo.', 'Al imprimirlo, el recibo lleva el directorio oficial con las 3 sucursales y www.mallaesa.com.');
  curY = drawStepBox(curY, 2, 'Cuentas por Cobrar: Quién le debe dinero', 'Una lista con nombres de clientes, folio de obra y cuánto dinero falta por cobrar al terminar. Así nunca se le olvidará cobrar un finiquito de obra.', 'Las obras terminadas con saldo pendiente aparecen con aviso para cobro inmediato.');
  curY = drawStepBox(curY, 3, 'Facturación Electrónica SAT (CFDI 4.0)', 'Para empresas o clientes que piden deducir impuestos. Genera el archivo PDF y XML timbrado conforme a las reglas actuales del SAT.', 'Permite facturas de anticipo del 50% y finiquitos de obra.');
  curY = drawStepBox(curY, 4, 'Cuentas por Pagar a Proveedores de Acero', 'Lleve el control de las facturas que le debe a acereras y distribuidores de malla, con su fecha de vencimiento para cuidar su buen historial de crédito.', 'Al autorizar una Orden de Compra, se agenda la cuenta por pagar en automático.');
  curY = drawStepBox(curY, 5, 'Personal y Asistencia (Reloj Checador 40 Horas)', 'Registro diario de entradas y salidas de instaladores y personal de taller. El sistema calcula la nómina semanal con sus horas extras limpias.', 'Le imprime la lista de raya lista para que los muchachos firmen su pago el fin de semana.');

  drawPageFooter(7);

  // =========================================================================
  // PÁGINA 8: PREGUNTAS FRECUENTES, GARANTÍA Y DIRECTORIO
  // =========================================================================
  doc.addPage();
  drawPageHeader('7. Preguntas Frecuentes & Directorio Oficial', 'Ayuda & Sucursales');

  curY = 38;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('CONSEJOS DE ORO PARA EL MANEJO DEL PROGRAMA:', MARGIN_X, curY);
  curY += 6;

  const faqs = [
    {
      q: '¿Qué hago si me equivoco al escribir un número o nombre?',
      a: 'No pasa nada. En todas las pantallas tiene botones de "Editar" o "Cancelar". Puede volver a escribir el dato correcto y presionar "Guardar Cambios".'
    },
    {
      q: '¿Cómo imprimo un recibo o cotización para dársela al cliente?',
      a: 'Haga clic en el botón con icono de impresora que dice "Imprimir / PDF". Si tiene impresora conectada, presione "Imprimir". Si quiere mandarlo por WhatsApp, elija "Guardar como PDF" y guárdelo en su computadora o celular.'
    },
    {
      q: '¿Puedo revisar el programa desde mi teléfono celular?',
      a: 'Sí. El programa se adapta a su teléfono. Para tenerlo como una aplicación en su pantalla principal, presione el botón negro "Instalar" que está en la parte superior.'
    },
    {
      q: '¿Cómo regreso al inicio si me pierdo de pantalla?',
      a: 'En la parte superior izquierda haga clic sobre el logotipo de MALLAESA o elija su rol en el menú lateral. Siempre lo regresará a su pantalla principal.'
    }
  ];

  faqs.forEach(item => {
    doc.setFillColor(COLOR_LIGHT_BG[0], COLOR_LIGHT_BG[1], COLOR_LIGHT_BG[2]);
    doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
    doc.setLineWidth(0.3);

    const qLines = doc.splitTextToSize(`¿?  ${item.q}`, CONTENT_W - 8);
    const aLines = doc.splitTextToSize(item.a, CONTENT_W - 12);
    const boxH = 9 + (qLines.length * 4.5) + (aLines.length * 4.2);

    doc.roundedRect(MARGIN_X, curY, CONTENT_W, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.text(qLines, MARGIN_X + 4, curY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(aLines, MARGIN_X + 8, curY + 6 + (qLines.length * 4.5) + 2);

    curY += boxH + 3.5;
  });

  // Directorio Final Destacado en Pie de Documento
  curY += 2;
  doc.setFillColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.roundedRect(MARGIN_X, curY, CONTENT_W, 48, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DIRECTORIO CORPORATIVO DE ATENCIÓN MALLAESA', PAGE_W / 2, curY + 7, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(200, 230, 215);
  doc.text('Presencia directa en el Centro, Bajío y Norte de la República Mexicana', PAGE_W / 2, curY + 12, { align: 'center' });

  // Cuadros blancos de sucursales en pie final
  const sY = curY + 16;
  sucursales.forEach((suc, idx) => {
    const colX = MARGIN_X + 4 + (idx * (colW + 2));
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(colX, sY, colW, 28, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.text(suc.title, colX + colW / 2, sY + 5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(60, 60, 60);
    const addr = doc.splitTextToSize(suc.addr, colW - 4);
    doc.text(addr, colX + 2, sY + 9.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(COLOR_SECONDARY[0], COLOR_SECONDARY[1], COLOR_SECONDARY[2]);
    doc.text(suc.wa, colX + 2, sY + 24.5);
  });

  drawPageFooter(8);

  // Guardar archivo en disco
  const outputPath = path.resolve('public/Manual_de_Usuario_MALLAESA.pdf');
  const pdfBytes = doc.output('arraybuffer');
  fs.writeFileSync(outputPath, Buffer.from(pdfBytes));

  console.log(`[PDF Generator] Manual de Usuario generado con éxito en: ${outputPath}`);
  console.log(`[PDF Generator] Tamaño del archivo: ${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB`);
  return outputPath;
}

// Ejecutar si se llama directamente
if (process.argv[1] && process.argv[1].endsWith('generate_manual_pdf.ts')) {
  generateUserManualPDF();
}
