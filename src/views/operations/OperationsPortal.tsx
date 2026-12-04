import React, { useState, useRef } from 'react';
import { useMallaesa } from '../../context/MallaesaContext';
import { WorkOrder, InventoryItem } from '../../types';
import confetti from 'canvas-confetti';
import {
  ClipboardList,
  Boxes,
  Camera,
  Calendar,
  Clock,
  MapPin,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Upload,
  PenTool,
  RotateCcw,
  ShieldCheck,
  Check,
  UserCheck,
  Navigation as NavigationIcon,
  Phone,
  TrendingUp,
  FileText,
  FileSpreadsheet,
  Printer,
  X,
  Plus,
  Wrench,
  Hammer,
  Package,
  CheckSquare,
  Square,
  Search,
  ArrowDownRight,
  ArrowUpRight
} from 'lucide-react';
import { WarehouseMovementsView } from '../../components/WarehouseMovementsView';
import { DailyWorkLogsView } from '../../components/DailyWorkLogsView';
import { VehicleChecklistView } from '../../components/VehicleChecklistView';
import { FieldExpensesView } from '../../components/FieldExpensesView';

export const OperationsPortal: React.FC<{
  activeModule: string;
  onNavigateModule?: (module: string) => void;
}> = ({ activeModule, onNavigateModule }) => {
  const {
    projects,
    workOrders,
    inventory,
    crews,
    createWorkOrder,
    updateWorkOrderStatus,
    submitFieldSignatureAndPhotos,
    adjustInventoryStock,
    dailyWorkLogs,
    vehicleLogs,
    toolMovements,
    addToolMovement,
    updateWorkOrderMaterialsSlip,
    submitWorkOrderDeliveryCertificate
  } = useMallaesa();

  const validTabs = ['ordenes', 'avance_diario', 'vehiculos', 'pagos_campo', 'almacen_movimientos', 'inventario', 'campo'];
  const resolvedTab = validTabs.includes(activeModule) ? activeModule : 'ordenes';

  const totalMetersInProcess = workOrders.reduce((sum, ot) => {
    return sum + (ot.linearMeters || 0);
  }, 0);

  // Create OT modal states
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedCrewId, setSelectedCrewId] = useState<string>(crews[0]?.id || '');
  const [scheduledDate, setScheduledDate] = useState<string>('2026-10-16');
  const [scheduledTime, setScheduledTime] = useState<string>('08:00 AM');

  // Field log modal states
  const [activeOTForReport, setActiveOTForReport] = useState<WorkOrder | null>(null);
  const [beforePhoto, setBeforePhoto] = useState<string>('');
  const [afterPhoto, setAfterPhoto] = useState<string>('');
  const [crewNotesInput, setCrewNotesInput] = useState<string>('');

  // Signature canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Inventory adjustment modal
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [stockInput, setStockInput] = useState<number>(0);

  // Vale de Despacho de Materiales a Almacén
  const [selectedOTForMaterialsSlip, setSelectedOTForMaterialsSlip] = useState<WorkOrder | null>(null);
  const [materialsSlipItems, setMaterialsSlipItems] = useState<{
    id: string;
    name: string;
    quantity: number;
    unit: string;
    delivered: boolean;
    deliveredAt?: string;
    receivedBy?: string;
  }[]>([]);

  const handleOpenMaterialsSlip = (ot: WorkOrder) => {
    const items = ot.materialsDeliverySlip && ot.materialsDeliverySlip.length > 0
      ? ot.materialsDeliverySlip
      : ot.materialsReserved.map(m => ({
          id: m.materialId,
          name: m.name,
          quantity: m.quantity,
          unit: m.unit,
          delivered: true,
          deliveredAt: ot.scheduledDate,
          receivedBy: ot.crewName
        }));
    setMaterialsSlipItems(items);
    setSelectedOTForMaterialsSlip(ot);
  };

  // Acta de Conformidad y Entrega Final de Obra
  const [selectedOTForDeliveryCert, setSelectedOTForDeliveryCert] = useState<WorkOrder | null>(null);
  const [certClientSigner, setCertClientSigner] = useState<string>('');
  const [certSatisfied, setCertSatisfied] = useState<boolean>(true);
  const [certNotes, setCertNotes] = useState<string>('');
  const deliveryCertCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawingCert, setIsDrawingCert] = useState<boolean>(false);
  const [hasCertSignature, setHasCertSignature] = useState<boolean>(false);

  // Sub-pestañas de Inventario: Materia Prima vs Herramientas vs Movimientos
  const [inventoryTab, setInventoryTab] = useState<'materia_prima' | 'herramientas' | 'movimientos_herramientas'>('materia_prima');

  // Modal para entrega / devolución de herramienta
  const [isToolModalOpen, setIsToolModalOpen] = useState<boolean>(false);
  const [toolModalType, setToolModalType] = useState<'entrega_salida' | 'devolucion_entrada'>('entrega_salida');
  const [toolId, setToolId] = useState<string>('');
  const [toolCrew, setToolCrew] = useState<string>('Cuadrilla Alfa');
  const [toolResponsible, setToolResponsible] = useState<string>('Roberto Mendoza');
  const [toolQuantity, setToolQuantity] = useState<number>(1);
  const [toolCondition, setToolCondition] = useState<'excelente' | 'bueno' | 'regular' | 'danado' | 'faltante'>('bueno');
  const [toolNotes, setToolNotes] = useState<string>('');

  // Canvas drawing for delivery certificate
  const startDrawingCert = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawingCert(true);
    const canvas = deliveryCertCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const drawCert = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingCert) return;
    const canvas = deliveryCertCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasCertSignature(true);
  };

  const stopDrawingCert = () => setIsDrawingCert(false);

  const clearCertCanvas = () => {
    const canvas = deliveryCertCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasCertSignature(false);
  };

  // Eligible projects for creating an OT (Advance confirmed or waiting OT)
  const eligibleProjects = projects.filter(
    p => p.advancePaid && !workOrders.some(ot => ot.projectId === p.id)
  );

  const handleCreateOT = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      alert('Por favor selecciona un proyecto con anticipo confirmado.');
      return;
    }
    const ot = createWorkOrder(selectedProjectId, selectedCrewId, scheduledDate, scheduledTime);
    alert(`¡Orden de Trabajo ${ot.folio} programada! Los materiales han sido descontados del almacén automáticamente.`);
    setSelectedProjectId('');
  };

  // Canvas drawing functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSubmitFieldReport = () => {
    if (!activeOTForReport) return;
    if (!hasSignature) {
      alert('Se requiere la firma digital de conformidad del cliente para concluir la obra y emitir la póliza de garantía.');
      return;
    }

    const canvas = canvasRef.current;
    const signatureData = canvas ? canvas.toDataURL() : 'Firma capturada';

    submitFieldSignatureAndPhotos(
      activeOTForReport.id,
      signatureData,
      beforePhoto ? [beforePhoto] : [],
      afterPhoto ? [afterPhoto] : [],
      crewNotesInput || 'Instalación concluida conforme a especificaciones técnicas.'
    );

    try {
      confetti({ particleCount: 80, spread: 70 });
    } catch {}

    alert('¡Reporte de campo guardado y firmado! Se ha emitido la Póliza de Garantía Digital y se notificó a Administración para el cobro del 50% de finiquito.');
    setActiveOTForReport(null);
    clearCanvas();
  };

  return (
    <div className="space-y-6">
      {/* TARJETAS DE MÉTRICAS OPERATIVAS EN CAMPO (KPIS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Órdenes de Trabajo</span>
            <ClipboardList className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">{workOrders.length}</div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            {workOrders.filter(w => w.status !== 'completada').length} activas en campo
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Metros en Campo</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">
            {totalMetersInProcess.toLocaleString()} <span className="text-xs font-normal text-stone-500">m</span>
          </div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            Programados en obra
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Cuadrillas Activas</span>
            <UserCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">{crews.length}</div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            Equipos especializados
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avances Firmados</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">{dailyWorkLogs?.length || 0}</div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            Bitácoras de avance
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Flotilla & Vehículos</span>
            <Truck className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">{vehicleLogs?.length || 0}</div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            Checklists de salida/llegada
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Almacén & Stock</span>
            <Boxes className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-black">{inventory.length}</div>
          <div className="text-[11px] text-stone-500 font-medium mt-0.5">
            Materiales controlados
          </div>
        </div>
      </div>

      {/* ========================================================
          MÓDULO 1: ÓRDENES DE TRABAJO (OT)
         ======================================================== */}
      {resolvedTab === 'ordenes' && (
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-black">
                Control de Órdenes de Trabajo (OT) & Asignación de Cuadrillas
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Programación de cuadrillas instaladoras, fechas, direcciones con mapas y salida de almacén.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1.5 bg-stone-100 rounded-lg text-black border border-stone-200">
                {workOrders.length} Órdenes Registradas
              </span>
            </div>
          </div>

          {/* Formulario de Asignación si hay proyectos elegibles con anticipo */}
          {eligibleProjects.length > 0 && (
            <div className="bg-stone-50 border border-stone-300 rounded-xl p-5 shadow-xs">
              <h3 className="font-bold text-sm text-black mb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#898A82]" />
                Asignar Nueva Orden de Trabajo para Proyecto con Anticipo Pagado
              </h3>

              <form onSubmit={handleCreateOT} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Proyecto Aprobado:</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                    required
                  >
                    <option value="">Selecciona proyecto...</option>
                    {eligibleProjects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.folio} - {p.clientName} ({p.linearMeters}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Cuadrilla Asignada:</label>
                  <select
                    value={selectedCrewId}
                    onChange={(e) => setSelectedCrewId(e.target.value)}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                  >
                    {crews.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.leadName} & {c.assistantName} ({c.vehicle.split('(')[0]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Fecha Programada:</label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                    required
                  >
                  </input>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-black hover:bg-stone-800 text-white font-bold rounded-lg transition"
                  >
                    Crear OT & Descontar Stock
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Listado de Órdenes de Trabajo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {workOrders.map((ot) => (
              <div
                key={ot.id}
                className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 bg-stone-100 text-black rounded border border-stone-200">
                      {ot.folio}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        ot.status === 'completada'
                          ? 'bg-emerald-100 text-emerald-900'
                          : ot.status === 'en_instalacion'
                          ? 'bg-blue-100 text-blue-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {ot.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1">
                    <h3 className="font-bold text-sm text-black">{ot.clientName}</h3>
                    <p className="text-xs text-stone-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#898A82]" /> {ot.address}
                    </p>
                    <p className="text-xs text-stone-500 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#898A82]" /> {ot.clientPhone}
                    </p>
                  </div>

                  <div className="mt-3 p-3 bg-stone-50 rounded-lg text-xs space-y-1.5 border border-stone-200/60">
                    <div className="flex justify-between">
                      <span className="text-stone-500 font-semibold">Cuadrilla Responsable:</span>
                      <span className="font-bold text-black">{ot.crewName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500 font-semibold">Fecha y Hora:</span>
                      <span className="font-bold text-black">{ot.scheduledDate} a las {ot.scheduledTime}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500 font-semibold">Metraje Instalado:</span>
                      <span className="font-bold text-black">{ot.linearMeters} metros ({ot.serviceType})</span>
                    </div>
                  </div>

                  {/* Materiales Salidos de Almacén */}
                  <div className="mt-3">
                    <span className="text-[10px] font-bold text-stone-500 uppercase block mb-1">
                      Materiales Asignados de Almacén:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ot.materialsReserved.map((m, idx) => (
                        <span key={idx} className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded font-medium">
                          {m.quantity} {m.unit} • {m.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Acciones de Operación */}
                <div className="mt-5 pt-3 border-t border-stone-100 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(ot.address)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-black py-1.5 px-2.5 rounded-lg border border-stone-200 transition"
                    >
                      <NavigationIcon className="w-3 h-3 text-[#898A82]" />
                      Ver en Maps
                    </a>

                    <div className="flex items-center gap-1.5">
                      {/* Botón: Vale de Despacho de Materiales a Almacén */}
                      <button
                        type="button"
                        onClick={() => handleOpenMaterialsSlip(ot)}
                        className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-stone-300"
                        title="Generar e imprimir vale de materiales para entregar al almacén"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                        <span>Vale Materiales</span>
                      </button>

                      {/* Botón: Acta de Entrega y Conformidad del Cliente */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOTForDeliveryCert(ot);
                          setCertClientSigner(ot.deliveryCertificateSignerName || ot.clientName);
                          setCertSatisfied(
                            ot.deliveryCertificateSatisfaction !== undefined
                              ? ot.deliveryCertificateSatisfaction === true || ot.deliveryCertificateSatisfaction === 'total'
                              : true
                          );
                          setCertNotes(ot.deliveryCertificateNotes || '');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${
                          ot.deliveryCertificateSigned || ot.clientSignature
                            ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                            : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                        }`}
                        title="Consultar o recabar firma de conformidad y entrega de obra"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{ot.deliveryCertificateSigned || ot.clientSignature ? 'Acta Firmada' : 'Acta de Entrega'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    {ot.status !== 'completada' ? (
                      <button
                        onClick={() => {
                          setActiveOTForReport(ot);
                          if (onNavigateModule) onNavigateModule('campo');
                        }}
                        className="w-full sm:w-auto px-4 py-2 bg-black hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Bitácora & Firma Rápida
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" /> Obra Concluida & Entregada
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================
          MÓDULO 2: CONTROL DE INVENTARIOS & ALMACÉN MALLAESA
         ======================================================== */}
      {resolvedTab === 'inventario' && (
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#898A82]">
                  Almacén & Maquinaria
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 bg-black text-white rounded-full">
                  Módulo 3 en 1
                </span>
              </div>
              <h2 className="text-xl font-bold text-black mt-1">
                Almacén Central & Control de Herramientas MALLAESA
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Control segmentado de insumos perimetrales, maquinaria/herramientas de cuadrilla y registro de salidas/devoluciones en almacén.
              </p>
            </div>

            {inventoryTab === 'movimientos_herramientas' && (
              <button
                type="button"
                onClick={() => {
                  setToolModalType('entrega_salida');
                  const firstTool = inventory.find(i => i.itemType === 'herramienta_equipo');
                  setToolId(firstTool ? firstTool.id : '');
                  setIsToolModalOpen(true);
                }}
                className="px-4 py-2 bg-black hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>+ Registrar Salida / Devolución</span>
              </button>
            )}
          </div>

          {/* Sub-pestañas de Navegación de Almacén */}
          <div className="flex border-b border-stone-200 gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setInventoryTab('materia_prima')}
              className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                inventoryTab === 'materia_prima'
                  ? 'border-black text-black'
                  : 'border-transparent text-stone-500 hover:text-black'
              }`}
            >
              <Package className="w-4 h-4 text-[#898A82]" />
              <span>1. Materia Prima & Materiales ({inventory.filter(i => i.itemType !== 'herramienta_equipo').length})</span>
            </button>

            <button
              type="button"
              onClick={() => setInventoryTab('herramientas')}
              className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                inventoryTab === 'herramientas'
                  ? 'border-black text-black'
                  : 'border-transparent text-stone-500 hover:text-black'
              }`}
            >
              <Wrench className="w-4 h-4 text-amber-600" />
              <span>2. Herramientas, Maquinaria & Equipos ({inventory.filter(i => i.itemType === 'herramienta_equipo').length})</span>
            </button>

            <button
              type="button"
              onClick={() => setInventoryTab('movimientos_herramientas')}
              className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                inventoryTab === 'movimientos_herramientas'
                  ? 'border-black text-black'
                  : 'border-transparent text-stone-500 hover:text-black'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <span>3. Bitácora de Salidas & Devoluciones ({toolMovements?.length || 0})</span>
            </button>
          </div>

          {/* SUB-TAB 1: MATERIA PRIMA E INSUMOS */}
          {inventoryTab === 'materia_prima' && (
            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
              <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <span className="text-xs font-bold text-stone-700">
                  Inventario de Rollos de Malla, Postes, Tubos, Concertina, Abrazaderas y Concreto
                </span>
                <span className="text-[11px] text-stone-500">
                  Semáforo automático por Stock Mínimo
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-stone-50/70 text-stone-600 border-b border-stone-200 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Código</th>
                      <th className="py-3 px-4">Descripción del Material</th>
                      <th className="py-3 px-4">Categoría</th>
                      <th className="py-3 px-4 text-center">Stock Actual</th>
                      <th className="py-3 px-4 text-center">Mínimo</th>
                      <th className="py-3 px-4 text-center">Estatus</th>
                      <th className="py-3 px-4">Ubicación</th>
                      <th className="py-3 px-4 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {inventory
                      .filter(item => item.itemType !== 'herramienta_equipo')
                      .map((item) => {
                        const isLowStock = item.stock <= item.minStock;
                        return (
                          <tr key={item.id} className="hover:bg-stone-50/60">
                            <td className="py-3 px-4 font-mono font-bold text-black">{item.code}</td>
                            <td className="py-3 px-4 font-semibold text-black">{item.name}</td>
                            <td className="py-3 px-4 capitalize text-stone-500">{item.category}</td>
                            <td className="py-3 px-4 text-center font-bold text-sm text-black">
                              {item.stock} <span className="text-[10px] font-normal text-stone-500">{item.unit}</span>
                            </td>
                            <td className="py-3 px-4 text-center text-stone-500 font-mono">
                              {item.minStock}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {isLowStock ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-800 animate-pulse">
                                  <AlertTriangle className="w-3 h-3" /> Stock Crítico
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                  Óptimo
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-stone-500">{item.location}</td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => {
                                  const newQty = prompt(`Ajustar stock de ${item.name}:`, String(item.stock));
                                  if (newQty !== null && !isNaN(Number(newQty))) {
                                    adjustInventoryStock(item.id, Number(newQty));
                                  }
                                }}
                                className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-black text-xs font-semibold rounded transition cursor-pointer"
                              >
                                Ajustar
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: HERRAMIENTAS, MAQUINARIA Y EQUIPOS */}
          {inventoryTab === 'herramientas' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-amber-700" />
                  <span>
                    Equipos de alto valor para instalación en obra: Soldadoras, generadores, sapos mecánicos, rotomartillos y cortapernos.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInventoryTab('movimientos_herramientas');
                    setToolModalType('entrega_salida');
                    const firstTool = inventory.find(i => i.itemType === 'herramienta_equipo');
                    setToolId(firstTool ? firstTool.id : '');
                    setIsToolModalOpen(true);
                  }}
                  className="px-3 py-1 bg-black text-white rounded-lg text-xs font-bold hover:bg-stone-800 transition cursor-pointer shrink-0"
                >
                  Asignar a Cuadrilla
                </button>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50/70 text-stone-600 border-b border-stone-200 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Código</th>
                        <th className="py-3 px-4">Equipo / Herramienta</th>
                        <th className="py-3 px-4">Categoría</th>
                        <th className="py-3 px-4 text-center">Disponible en Almacén</th>
                        <th className="py-3 px-4 text-center">Mínimo</th>
                        <th className="py-3 px-4">Ubicación Bodega</th>
                        <th className="py-3 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {inventory
                        .filter(item => item.itemType === 'herramienta_equipo')
                        .map((item) => {
                          const isLowStock = item.stock <= item.minStock;
                          return (
                            <tr key={item.id} className="hover:bg-stone-50/60">
                              <td className="py-3 px-4 font-mono font-bold text-black">{item.code}</td>
                              <td className="py-3 px-4 font-semibold text-black flex items-center gap-2">
                                <Wrench className="w-3.5 h-3.5 text-stone-500" />
                                {item.name}
                              </td>
                              <td className="py-3 px-4 capitalize text-stone-500">{item.category}</td>
                              <td className="py-3 px-4 text-center font-bold text-sm text-black">
                                {item.stock} <span className="text-[10px] font-normal text-stone-500">{item.unit}</span>
                              </td>
                              <td className="py-3 px-4 text-center text-stone-500 font-mono">
                                {item.minStock}
                              </td>
                              <td className="py-3 px-4 text-stone-500">{item.location}</td>
                              <td className="py-3 px-4 text-right flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setToolId(item.id);
                                    setToolModalType('entrega_salida');
                                    setIsToolModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold rounded transition cursor-pointer"
                                >
                                  Entregar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setToolId(item.id);
                                    setToolModalType('devolucion_entrada');
                                    setIsToolModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold rounded transition cursor-pointer"
                                >
                                  Devolver
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: REGISTRO DE SALIDAS Y DEVOLUCIONES DE HERRAMIENTAS */}
          {inventoryTab === 'movimientos_herramientas' && (
            <div className="space-y-4">
              <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-stone-900 text-xs uppercase tracking-wider">
                      Historial de Entregas y Devoluciones de Maquinaria a Cuadrillas
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Evita pérdidas y deslindes de responsabilidad asignando formalmente cada equipo al cabo o instalador responsable.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setToolModalType('entrega_salida');
                      const firstTool = inventory.find(i => i.itemType === 'herramienta_equipo');
                      setToolId(firstTool ? firstTool.id : '');
                      setIsToolModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 bg-black hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Nuevo Registro</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50/70 text-stone-600 border-b border-stone-200 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Folio</th>
                        <th className="py-3 px-4">Tipo Movimiento</th>
                        <th className="py-3 px-4">Herramienta / Equipo</th>
                        <th className="py-3 px-4 text-center">Cant.</th>
                        <th className="py-3 px-4">Cuadrilla Asignada</th>
                        <th className="py-3 px-4">Responsable (Cabo)</th>
                        <th className="py-3 px-4">Fecha</th>
                        <th className="py-3 px-4 text-center">Estado Físico</th>
                        <th className="py-3 px-4">Recibió en Almacén</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {(toolMovements || []).length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-stone-400">
                            No se han registrado movimientos de herramientas todavía.
                          </td>
                        </tr>
                      ) : (
                        toolMovements.map((mov) => {
                          const isExit = mov.type === 'entrega_salida';
                          return (
                            <tr key={mov.id} className="hover:bg-stone-50/60">
                              <td className="py-3 px-4 font-mono font-bold text-black">{mov.folio}</td>
                              <td className="py-3 px-4">
                                {isExit ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[10px] bg-amber-100 text-amber-900 border border-amber-200">
                                    <ArrowUpRight className="w-3 h-3 text-amber-700" />
                                    Salida a Cuadrilla
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-100 text-emerald-900 border border-emerald-200">
                                    <ArrowDownRight className="w-3 h-3 text-emerald-700" />
                                    Devolución a Almacén
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 font-bold text-stone-900">{mov.toolName}</td>
                              <td className="py-3 px-4 text-center font-bold text-black">{mov.quantity} pza(s)</td>
                              <td className="py-3 px-4 font-semibold text-stone-800">{mov.crewName}</td>
                              <td className="py-3 px-4 text-stone-700">{mov.responsibleName}</td>
                              <td className="py-3 px-4 text-stone-500 font-mono">{mov.date}</td>
                              <td className="py-3 px-4 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold capitalize ${
                                  mov.condition === 'excelente' || mov.condition === 'bueno'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : mov.condition === 'regular'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-red-50 text-red-800 border border-red-200'
                                }`}>
                                  {mov.condition}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-stone-500">{mov.receivedBy}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          MÓDULO 3: BITÁCORA EN CAMPO & FIRMA DE CONFORMIDAD
         ======================================================== */}
      {resolvedTab === 'campo' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-black">
                Bitácora Digital de Campo & Firma de Conformidad
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Subida de fotografías de antes/después y recolección de firma táctil del cliente al entregar la obra perimetral.
              </p>
            </div>
          </div>

          {/* Selector de orden activa si no hay una seleccionada */}
          {!activeOTForReport && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-black">
                Selecciona la Orden de Trabajo para Registrar Bitácora:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {workOrders.map(ot => (
                  <button
                    key={ot.id}
                    onClick={() => setActiveOTForReport(ot)}
                    className="p-4 border border-stone-200 rounded-lg text-left hover:border-black transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-mono font-bold text-black">{ot.folio}</span>
                        <span className="text-[10px] uppercase font-bold text-stone-500">{ot.status}</span>
                      </div>
                      <h4 className="font-bold text-sm text-black mt-1">{ot.clientName}</h4>
                      <p className="text-xs text-stone-500 mt-0.5">{ot.address}</p>
                    </div>
                    <span className="mt-3 text-xs text-black font-semibold flex items-center gap-1">
                      Abrir Bitácora de Campo &rarr;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeOTForReport && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
              {/* Encabezado */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200 gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-stone-500">
                    {activeOTForReport.folio}
                  </span>
                  <h3 className="text-lg font-bold text-black">
                    {activeOTForReport.clientName}
                  </h3>
                  <p className="text-xs text-stone-500">{activeOTForReport.address}</p>
                </div>
                <button
                  onClick={() => setActiveOTForReport(null)}
                  className="text-xs text-stone-500 hover:text-black self-start sm:self-auto"
                >
                  Cambiar Orden
                </button>
              </div>

              {/* Sección Fotos de Antes y Después */}
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-stone-500 mb-3">
                  1. Registro Fotográfico de Evidencia en Obra:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Foto de Antes */}
                  <div className="border border-stone-200 rounded-xl p-4 bg-stone-50 text-center flex flex-col items-center justify-center min-h-[160px]">
                    <span className="text-xs font-bold text-black mb-2">Foto de Terreno / Antes</span>
                    {beforePhoto || activeOTForReport.beforePhotos[0] ? (
                      <img
                        src={beforePhoto || activeOTForReport.beforePhotos[0]}
                        alt="Antes"
                        className="h-32 w-full object-cover rounded-lg border border-stone-300"
                      />
                    ) : (
                      <div className="space-y-1">
                        <Camera className="w-8 h-8 text-[#898A82] mx-auto" />
                        <span className="text-xs text-stone-500 block">Capturar foto inicial</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const r = new FileReader();
                              r.onload = ev => setBeforePhoto(ev.target?.result as string);
                              r.readAsDataURL(file);
                            }
                          }}
                          className="text-xs text-stone-500 mt-1 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-stone-200 file:text-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Foto de Después */}
                  <div className="border border-stone-200 rounded-xl p-4 bg-stone-50 text-center flex flex-col items-center justify-center min-h-[160px]">
                    <span className="text-xs font-bold text-black mb-2">Foto de Obra Concluida / Después</span>
                    {afterPhoto || activeOTForReport.afterPhotos[0] ? (
                      <img
                        src={afterPhoto || activeOTForReport.afterPhotos[0]}
                        alt="Después"
                        className="h-32 w-full object-cover rounded-lg border border-stone-300"
                      />
                    ) : (
                      <div className="space-y-1">
                        <Camera className="w-8 h-8 text-[#898A82] mx-auto" />
                        <span className="text-xs text-stone-500 block">Capturar obra terminada</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const r = new FileReader();
                              r.onload = ev => setAfterPhoto(ev.target?.result as string);
                              r.readAsDataURL(file);
                            }
                          }}
                          className="text-xs text-stone-500 mt-1 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-black file:text-white file:text-xs"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bitácora de Observaciones */}
              <div>
                <label className="block text-xs font-bold text-black mb-1">
                  2. Observaciones y Notas Técnicas de la Cuadrilla:
                </label>
                <textarea
                  rows={2}
                  value={crewNotesInput}
                  onChange={(e) => setCrewNotesInput(e.target.value)}
                  placeholder="Detallar condiciones de fijación, alineación y pruebas de tensión realizadas..."
                  className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                ></textarea>
              </div>

              {/* LIENZO DE FIRMA DIGITAL DE CONFORMIDAD */}
              <div className="border-t border-stone-200 pt-5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-black flex items-center gap-1.5">
                      <PenTool className="w-4 h-4 text-[#898A82]" />
                      3. Firma Digital de Conformidad del Cliente (Pantalla Táctil):
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      El cliente confirma la recepción y correcta instalación del sistema de seguridad perimetral.
                    </p>
                  </div>
                  <button
                    onClick={clearCanvas}
                    className="flex items-center gap-1 text-xs text-stone-500 hover:text-black"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Limpiar firma
                  </button>
                </div>

                <div className="border-2 border-stone-300 rounded-xl overflow-hidden bg-white touch-none">
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={160}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-36 cursor-crosshair block"
                  />
                </div>
              </div>

              {/* Botón de Finalización */}
              <div className="pt-4 border-t border-stone-200 flex justify-end">
                <button
                  onClick={handleSubmitFieldReport}
                  className="px-8 py-3 bg-black hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Concluir Obra, Guardar Firma & Emitir Garantía
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          MÓDULO: ALMACÉN - SOLICITUDES DE INGRESO Y EGRESO
         ======================================================== */}
      {resolvedTab === 'almacen_movimientos' && (
        <WarehouseMovementsView />
      )}

      {/* ========================================================
          MÓDULO: AVANCE DIARIO DE CUADRILLA & BITÁCORA (PUNTO 8)
         ======================================================== */}
      {resolvedTab === 'avance_diario' && (
        <DailyWorkLogsView />
      )}

      {/* ========================================================
          MÓDULO: CONTROL VEHICULAR & FLOTILLA (PUNTO 12)
         ======================================================== */}
      {resolvedTab === 'vehiculos' && (
        <VehicleChecklistView />
      )}

      {/* ========================================================
          MÓDULO: REGISTRO DE PAGOS EN CAMPO Y TICKETS
         ======================================================== */}
      {resolvedTab === 'pagos_campo' && (
        <FieldExpensesView allowCrewRegisterOnly={true} />
      )}

      {/* ========================================================
          MODAL 1: VALE DE DESPACHO DE MATERIALES A ALMACÉN
         ======================================================== */}
      {selectedOTForMaterialsSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 space-y-5 border border-stone-300 print:shadow-none print:border-none print:p-6 print:max-w-none my-auto">
            {/* Membrete Oficial MALLAESA */}
            <div className="flex justify-between items-start border-b-2 border-black pb-4">
              <div>
                <img
                  src="/mallaesalogo.png"
                  alt="MALLAESA"
                  className="h-12 w-auto object-contain mb-1"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = 'https://appdesignproyectos.com/mallaesalogo.png';
                  }}
                />
                <h3 className="font-black text-sm tracking-tight text-black">MALLA INDUSTRIAL Y RESIDENCIAL S.A. DE C.V.</h3>
                <p className="text-[10px] text-stone-500">Almacén Central • Control y Despacho de Insumos para Instalación</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Vale de Despacho</span>
                <span className="font-mono font-black text-lg text-black">VALE-{selectedOTForMaterialsSlip.folio}</span>
                <p className="text-[11px] text-stone-500 font-semibold mt-0.5">Fecha: {selectedOTForMaterialsSlip.scheduledDate}</p>
              </div>
            </div>

            {/* Datos de la Orden y Cuadrilla */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-3.5 rounded-xl text-xs border border-stone-200">
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Proyecto & Cliente</span>
                <p className="font-bold text-black">{selectedOTForMaterialsSlip.clientName}</p>
                <p className="text-stone-600 text-[11px] mt-0.5">{selectedOTForMaterialsSlip.address}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase block">Cuadrilla Asignada & Hora</span>
                <p className="font-bold text-stone-900">{selectedOTForMaterialsSlip.crewName}</p>
                <p className="text-stone-600 text-[11px] mt-0.5">Salida Programada: {selectedOTForMaterialsSlip.scheduledTime} • Metros: {selectedOTForMaterialsSlip.linearMeters} ml</p>
              </div>
            </div>

            {/* Checklist de Materiales a Despachar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-black flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-stone-700" />
                  Relación de Materiales Solicitados para Instalación:
                </h4>
                <span className="text-[11px] text-stone-500">
                  Marca con casilla los insumos verificados al entregar
                </span>
              </div>

              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-stone-100 text-stone-700 font-bold uppercase text-[10px] border-b border-stone-200">
                    <tr>
                      <th className="py-2.5 px-3 text-center w-12">Surtido</th>
                      <th className="py-2.5 px-3">Descripción del Material</th>
                      <th className="py-2.5 px-3 text-center">Cantidad</th>
                      <th className="py-2.5 px-3 text-center">Unidad</th>
                      <th className="py-2.5 px-3">Estatus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {materialsSlipItems.map((item, index) => (
                      <tr key={item.id || index} className="hover:bg-stone-50/60">
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={item.delivered}
                            onChange={(e) => {
                              const updated = [...materialsSlipItems];
                              updated[index] = { ...updated[index], delivered: e.target.checked };
                              setMaterialsSlipItems(updated);
                            }}
                            className="w-4 h-4 rounded text-black border-stone-300 focus:ring-black cursor-pointer print:hidden"
                          />
                          <span className="hidden print:inline font-bold">
                            {item.delivered ? '✓' : '—'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-black">{item.name}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-black text-sm">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-center text-stone-500">{item.unit}</td>
                        <td className="py-2.5 px-3">
                          {item.delivered ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Entregado a Cuadrilla
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                              Pendiente Surtir
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Firmas de Almacén y Cabo */}
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-stone-200 text-center text-xs">
              <div>
                <div className="border-b border-stone-400 pb-12"></div>
                <p className="font-bold text-black mt-2">Encargado de Almacén Central</p>
                <p className="text-[10px] text-stone-500">MALLAESA Entrega de Materiales</p>
              </div>
              <div>
                <div className="border-b border-stone-400 pb-12"></div>
                <p className="font-bold text-black mt-2">{selectedOTForMaterialsSlip.crewName}</p>
                <p className="text-[10px] text-stone-500">Cabo / Responsable Recibe Conforme</p>
              </div>
            </div>

            {/* Acciones */}
            <div className="flex justify-between items-center pt-4 border-t border-stone-200 print:hidden">
              <button
                type="button"
                onClick={() => {
                  updateWorkOrderMaterialsSlip(selectedOTForMaterialsSlip.id, materialsSlipItems);
                  alert('¡Vale de despacho actualizado y guardado correctamente!');
                }}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer border border-stone-300"
              >
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Guardar Estado</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Vale</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOTForMaterialsSlip(null)}
                  className="px-5 py-2 bg-black hover:bg-stone-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: ACTA DE ENTREGA Y CONFORMIDAD DEL CLIENTE
         ======================================================== */}
      {selectedOTForDeliveryCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 space-y-5 border border-stone-300 print:shadow-none print:border-none print:p-6 print:max-w-none my-auto">
            {/* Membrete Oficial MALLAESA */}
            <div className="flex justify-between items-start border-b-2 border-black pb-4">
              <div>
                <img
                  src="/mallaesalogo.png"
                  alt="MALLAESA"
                  className="h-12 w-auto object-contain mb-1"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = 'https://appdesignproyectos.com/mallaesalogo.png';
                  }}
                />
                <h3 className="font-black text-sm tracking-tight text-black">MALLA INDUSTRIAL Y RESIDENCIAL S.A. DE C.V.</h3>
                <p className="text-[10px] text-stone-500">MALLAESA Seguridad Perimetral • RFC: MIR120405H72</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 block mb-1">
                  Acta Oficial de Entrega
                </span>
                <span className="font-mono font-black text-lg text-black">
                  {selectedOTForDeliveryCert.deliveryCertificateFolio || `ACTA-${selectedOTForDeliveryCert.folio}`}
                </span>
                <p className="text-[11px] text-stone-500 font-semibold mt-0.5">
                  Fecha: {selectedOTForDeliveryCert.deliveryCertificateDate || new Date().toISOString().split('T')[0]}
                </p>
              </div>
            </div>

            {/* Datos Técnicos de la Obra */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs space-y-2">
              <h4 className="font-bold text-stone-900 uppercase text-[11px] tracking-wider border-b border-stone-200 pb-1">
                Datos de la Instalación Concluida
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-stone-500 text-[10px] block">Cliente / Razón Social:</span>
                  <span className="font-bold text-black text-sm">{selectedOTForDeliveryCert.clientName}</span>
                  <span className="text-stone-500 text-[10px] block mt-1">Ubicación del Predio / Obra:</span>
                  <span className="font-semibold text-stone-800">{selectedOTForDeliveryCert.address}</span>
                </div>
                <div>
                  <span className="text-stone-500 text-[10px] block">Cuadrilla Instaladora:</span>
                  <span className="font-bold text-stone-800">{selectedOTForDeliveryCert.crewName}</span>
                  <span className="text-stone-500 text-[10px] block mt-1">Longitud y Tipo de Cerco:</span>
                  <span className="font-bold text-black">{selectedOTForDeliveryCert.linearMeters} metros lineales instalados</span>
                </div>
              </div>
            </div>

            {/* Declaración de Recepción y Conformidad */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-2">
              <h4 className="font-bold text-emerald-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Declaración de Conformidad y Recepción Técnica a Entera Satisfacción
              </h4>
              <p className="text-emerald-900 leading-relaxed text-[11px]">
                El suscrito manifiesta que el personal técnico de <strong>MALLA INDUSTRIAL Y RESIDENCIAL S.A. DE C.V.</strong> ha concluido formalmente los trabajos de instalación perimetral conforme a los términos contratados. Se han inspeccionado la verticalidad de postes, la tensión uniforme de la malla o reja, fijación de accesorios y limpieza general del área de trabajo.
              </p>

              {(!selectedOTForDeliveryCert.deliveryCertificateSigned && !selectedOTForDeliveryCert.clientSignature) ? (
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-black">
                    <input
                      type="checkbox"
                      checked={certSatisfied}
                      onChange={e => setCertSatisfied(e.target.checked)}
                      className="w-4 h-4 rounded text-black border-stone-300 focus:ring-black"
                    />
                    <span>Recepción 100% Conforme y sin observaciones</span>
                  </label>
                </div>
              ) : (
                <div className="pt-1 font-bold text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Obra Recibida a Plena Conformidad por el Cliente</span>
                </div>
              )}
            </div>

            {/* Si ya está firmada: Mostrar firma digital y fecha */}
            {(selectedOTForDeliveryCert.deliveryCertificateSigned || selectedOTForDeliveryCert.clientSignature) ? (
              <div className="border border-stone-200 rounded-xl p-4 bg-stone-50 text-center space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                  Firma Digital del Cliente Registrada:
                </span>
                {selectedOTForDeliveryCert.clientSignature && (
                  <img
                    src={selectedOTForDeliveryCert.clientSignature}
                    alt="Firma del Cliente"
                    className="h-28 mx-auto object-contain bg-white p-2 rounded-lg border border-stone-200"
                  />
                )}
                <p className="font-bold text-black text-xs">
                  {selectedOTForDeliveryCert.deliveryCertificateSignerName || selectedOTForDeliveryCert.clientName}
                </p>
                <p className="text-[10px] text-stone-500 font-mono">
                  Sello Digital de Entrega: {selectedOTForDeliveryCert.deliveryCertificateDate || selectedOTForDeliveryCert.completedAt || 'Validado por MALLAESA'}
                </p>
              </div>
            ) : (
              /* Si NO está firmada: Formulario de Firma Táctil */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-black mb-1">
                      Nombre Completo de Quien Recibe la Obra:
                    </label>
                    <input
                      type="text"
                      value={certClientSigner}
                      onChange={e => setCertClientSigner(e.target.value)}
                      placeholder="Nombre del cliente o representante en obra"
                      className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black mb-1">
                      Observaciones / Notas de Entrega (Opcional):
                    </label>
                    <input
                      type="text"
                      value={certNotes}
                      onChange={e => setCertNotes(e.target.value)}
                      placeholder="Ej. Se entrega llave de portón peatonal"
                      className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="border border-stone-300 rounded-xl p-3 bg-stone-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-black flex items-center gap-1.5">
                      <PenTool className="w-4 h-4 text-stone-700" />
                      Firma en Pantalla Táctil / Ratón del Cliente:
                    </span>
                    <button
                      type="button"
                      onClick={clearCertCanvas}
                      className="flex items-center gap-1 text-xs text-stone-500 hover:text-black cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Limpiar firma
                    </button>
                  </div>

                  <div className="border-2 border-dashed border-stone-300 rounded-lg overflow-hidden bg-white touch-none">
                    <canvas
                      ref={deliveryCertCanvasRef}
                      width={650}
                      height={140}
                      onMouseDown={startDrawingCert}
                      onMouseMove={drawCert}
                      onMouseUp={stopDrawingCert}
                      onMouseLeave={stopDrawingCert}
                      onTouchStart={startDrawingCert}
                      onTouchMove={drawCert}
                      onTouchEnd={stopDrawingCert}
                      className="w-full h-32 cursor-crosshair block"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Firmas Impresas */}
            <div className="grid grid-cols-2 gap-8 pt-6 border-t border-stone-200 text-center text-xs">
              <div>
                <p className="font-bold text-black">{selectedOTForDeliveryCert.crewName}</p>
                <p className="text-[10px] text-stone-500">MALLAESA Operaciones & Instalación</p>
              </div>
              <div>
                <p className="font-bold text-black">
                  {certClientSigner || selectedOTForDeliveryCert.deliveryCertificateSignerName || selectedOTForDeliveryCert.clientName}
                </p>
                <p className="text-[10px] text-stone-500">Cliente / Recepción Conforme</p>
              </div>
            </div>

            {/* Botones de Acción */}
            <div className="flex justify-between items-center pt-4 border-t border-stone-200 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedOTForDeliveryCert(null)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cerrar
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-black font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Acta (PDF)</span>
                </button>

                {(!selectedOTForDeliveryCert.deliveryCertificateSigned && !selectedOTForDeliveryCert.clientSignature) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!hasCertSignature) {
                        alert('Por favor solicite la firma del cliente en el recuadro antes de concluir.');
                        return;
                      }
                      const canvas = deliveryCertCanvasRef.current;
                      const signatureData = canvas ? canvas.toDataURL() : '';
                      submitWorkOrderDeliveryCertificate(selectedOTForDeliveryCert.id, {
                        clientSignature: signatureData,
                        clientName: certClientSigner || selectedOTForDeliveryCert.clientName,
                        signatureDate: new Date().toISOString().split('T')[0],
                        satisfied: certSatisfied,
                        notes: certNotes
                      });
                      try { confetti({ particleCount: 80, spread: 70 }); } catch {}
                      alert('¡Acta de Entrega firmada! La orden de trabajo ha sido concluida formalmente y queda archivada.');
                      setSelectedOTForDeliveryCert(null);
                    }}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span>Firmar Acta y Concluir Obra</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: REGISTRO DE SALIDA / DEVOLUCIÓN DE HERRAMIENTA
         ======================================================== */}
      {isToolModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-stone-300 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-base text-black">
                  {toolModalType === 'entrega_salida' ? 'Entrega de Herramienta a Cuadrilla' : 'Devolución de Herramienta a Almacén'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsToolModalOpen(false)}
                className="text-stone-400 hover:text-black font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const selectedTool = inventory.find(i => i.id === toolId);
                if (!selectedTool) {
                  alert('Selecciona una herramienta.');
                  return;
                }
                addToolMovement({
                  toolId,
                  toolName: selectedTool.name,
                  type: toolModalType,
                  date: new Date().toISOString().split('T')[0],
                  crewName: toolCrew,
                  responsibleName: toolResponsible,
                  quantity: toolQuantity,
                  condition: toolCondition,
                  notes: toolNotes,
                  receivedBy: 'Encargado de Almacén'
                });
                alert(`¡Movimiento registrado con éxito! Stock de ${selectedTool.name} actualizado automáticamente.`);
                setIsToolModalOpen(false);
                setToolNotes('');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-bold text-stone-700 mb-1">Tipo de Movimiento:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setToolModalType('entrega_salida')}
                    className={`py-2 px-3 rounded-lg font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      toolModalType === 'entrega_salida'
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-stone-50 text-stone-600 border-stone-200'
                    }`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 text-amber-700" />
                    <span>Salida / Asignación</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolModalType('devolucion_entrada')}
                    className={`py-2 px-3 rounded-lg font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      toolModalType === 'devolucion_entrada'
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : 'bg-stone-50 text-stone-600 border-stone-200'
                    }`}
                  >
                    <ArrowDownRight className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Devolución / Entrada</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Herramienta o Maquinaria:</label>
                <select
                  value={toolId}
                  onChange={e => setToolId(e.target.value)}
                  required
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg font-semibold"
                >
                  {inventory
                    .filter(i => i.itemType === 'herramienta_equipo')
                    .map(tool => (
                      <option key={tool.id} value={tool.id}>
                        {tool.name} (En almacén: {tool.stock} {tool.unit})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Cuadrilla:</label>
                  <select
                    value={toolCrew}
                    onChange={e => {
                      setToolCrew(e.target.value);
                      const matching = crews.find(c => `Cuadrilla ${c.leadName}` === e.target.value);
                      if (matching) setToolResponsible(matching.leadName);
                    }}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg font-semibold"
                  >
                    {crews.map(c => (
                      <option key={c.id} value={`Cuadrilla ${c.leadName}`}>
                        Cuadrilla {c.leadName} & {c.assistantName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Responsable (Cabo):</label>
                  <input
                    type="text"
                    value={toolResponsible}
                    onChange={e => setToolResponsible(e.target.value)}
                    required
                    placeholder="Nombre del instalador"
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Cantidad:</label>
                  <input
                    type="number"
                    min={1}
                    value={toolQuantity}
                    onChange={e => setToolQuantity(Number(e.target.value))}
                    required
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Estado Físico:</label>
                  <select
                    value={toolCondition}
                    onChange={e => setToolCondition(e.target.value as any)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg font-semibold capitalize"
                  >
                    <option value="excelente">Excelente / Como nueva</option>
                    <option value="bueno">Bueno / Operativa</option>
                    <option value="regular">Regular / Desgaste normal</option>
                    <option value="danado">Dañada / Requiere taller</option>
                    <option value="faltante">Faltante / Extraviada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Notas u Observaciones:</label>
                <textarea
                  rows={2}
                  value={toolNotes}
                  onChange={e => setToolNotes(e.target.value)}
                  placeholder="Detalles de cables, brocas, estuche o condiciones de entrega..."
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsToolModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black hover:bg-stone-800 text-white font-bold rounded-xl transition cursor-pointer shadow-md"
                >
                  Confirmar Movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
