import React, { useState } from 'react';
import { useMallaesa } from '../context/MallaesaContext';
import { PurchaseOrder, PurchaseOrderItem } from '../types';
import { OFFICIAL_PRICE_LIST } from '../data/officialPriceList';
import confetti from 'canvas-confetti';
import {
  ShoppingCart,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  ArrowRight,
  Printer,
  Trash2,
  Building2,
  AlertCircle,
  PackageCheck,
  FileText,
  DollarSign,
  Share2,
  Phone,
  MessageSquare,
  Send,
  Check,
  User
} from 'lucide-react';

export const PurchaseOrdersView: React.FC = () => {
  const {
    purchaseOrders,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
    receivePurchaseOrderIntoWarehouse,
    inventory,
    suppliers
  } = useMallaesa();

  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [previewPO, setPreviewPO] = useState<PurchaseOrder | null>(null);

  // Form states for new Purchase Order
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [provider, setProvider] = useState<string>('');
  const [rfc, setRfc] = useState<string>('');
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [deliveryDateEstimated, setDeliveryDateEstimated] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Items builder for PO (starts empty and clean)
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);

  const [newItemDesc, setNewItemDesc] = useState<string>('');
  const [newItemQty, setNewItemQty] = useState<number>(10);
  const [newItemCost, setNewItemCost] = useState<number>(250);
  const [newItemUnit, setNewItemUnit] = useState<string>('Pieza');
  const [newItemInvId, setNewItemInvId] = useState<string>('');

  // Abrir modal de creación limpio y amigable
  const handleOpenCreateModal = () => {
    const firstSupplier = suppliers[0];
    if (firstSupplier) {
      setSelectedSupplierId(firstSupplier.id);
      setProvider(firstSupplier.commercialName || firstSupplier.businessName);
      setRfc(firstSupplier.rfc || '');
      setContactName(firstSupplier.contactName || '');
      setContactPhone(firstSupplier.phone || '');
    } else {
      setSelectedSupplierId('');
      setProvider('');
      setRfc('');
      setContactName('');
      setContactPhone('');
    }

    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 5);
    setDeliveryDateEstimated(nextWeek.toISOString().split('T')[0]);
    setNotes('Material puesto en almacén central MALLAESA con remisión y certificado de calidad.');
    setItems([]); // Inicia completamente limpio sin partidas de ejemplo

    const firstInv = inventory[0];
    if (firstInv) {
      setNewItemInvId(firstInv.id);
      setNewItemDesc(firstInv.name);
      setNewItemUnit(firstInv.unit);
      setNewItemCost(firstInv.unitCost || 250);
      setNewItemQty(10);
    }
    setIsModalOpen(true);
  };

  const handleAddItemToPO = () => {
    const inv = inventory.find(i => i.id === newItemInvId);
    const desc = newItemDesc || inv?.name;
    if (!desc) {
      alert('Por favor selecciona un material de la lista.');
      return;
    }
    const qty = Number(newItemQty) || 1;
    const cost = Number(newItemCost) || 0;
    const total = Number((qty * cost).toFixed(2));

    setItems(prev => [
      ...prev,
      {
        id: `poi-${Date.now()}`,
        description: desc,
        quantity: qty,
        unit: newItemUnit || inv?.unit || 'Pieza',
        unitCost: cost,
        total,
        inventoryItemId: newItemInvId || undefined
      }
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const subtotal = items.reduce((sum, i) => sum + i.total, 0);
  const iva = Number((subtotal * 0.16).toFixed(2));
  const total = Number((subtotal + iva).toFixed(2));

  // Limpieza de teléfono y formato WhatsApp para México
  const cleanPhoneForWhatsApp = (phone?: string) => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) return `52${digits}`;
    return digits;
  };

  // Generador de mensaje profesional de WhatsApp para proveedores
  const generateWhatsAppMessage = (po: PurchaseOrder) => {
    const itemsList = po.items
      .map((it, idx) => `${idx + 1}. *${it.quantity} ${it.unit}* • ${it.description} — $${it.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`)
      .join('\n');

    return `*MALLA INDUSTRIAL Y RESIDENCIAL S.A. DE C.V. (MALLAESA)*
*ORDEN DE COMPRA OFICIAL:* ${po.folio}

Estimado(a) ${po.contactName || po.provider}:
Por este medio le compartimos la Orden de Compra formal para surtido de materiales:

🏢 *Proveedor:* ${po.provider}
📋 *RFC:* ${po.rfc}
📅 *Fecha de Emisión:* ${po.date}
🚚 *Fecha de Entrega Requerida:* ${po.deliveryDateEstimated || 'A convenir'}

📦 *RELACIÓN DE MATERIALES SOLICITADOS:*
${itemsList}

----------------------------------------
💰 *Subtotal:* $${po.subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
📑 *IVA (16%):* $${po.iva.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
💵 *TOTAL ORDEN DE COMPRA:* $${po.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
----------------------------------------

${po.notes ? `📝 *Observaciones de Entrega:* ${po.notes}\n\n` : ''}Favor de confirmar de recibido este pedido, fecha programada de embarque y datos de cuenta bancaria para pago o transferencia.

¡Muchas gracias!
*MALLAESA Seguridad Perimetral*
Tel / WhatsApp: (81) 3406-0349`;
  };

  // Enviar por WhatsApp con 1 clic
  const handleSendWhatsApp = (po: PurchaseOrder) => {
    let phone = cleanPhoneForWhatsApp(po.contactPhone);
    if (!phone) {
      const entered = prompt(`Ingresa el número de WhatsApp para enviar la OC a ${po.provider} (10 dígitos):`, '');
      if (!entered) return;
      phone = cleanPhoneForWhatsApp(entered);
    }
    const message = generateWhatsAppMessage(po);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleCreatePO = (e: React.FormEvent, andSendWhatsApp = false) => {
    e.preventDefault();
    if (!provider) {
      alert('⚠️ Por favor selecciona o escribe el nombre del proveedor.');
      return;
    }

    if (items.length === 0) {
      alert('⚠️ La lista está vacía. Selecciona un material arriba y haz clic en "+ Añadir Material a la Orden" antes de guardar.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const newPO = createPurchaseOrder({
      provider,
      rfc: rfc || 'XAXX010101000',
      contactName,
      contactPhone,
      date: today,
      deliveryDateEstimated: deliveryDateEstimated || today,
      items,
      subtotal,
      iva,
      total,
      status: 'autorizada',
      approvedBy: 'Eduardo Siller (Director General)',
      notes
    });

    try {
      confetti({ particleCount: 70, spread: 60 });
    } catch {}

    setIsModalOpen(false);

    if (andSendWhatsApp) {
      handleSendWhatsApp(newPO);
    } else {
      alert(`¡Orden de Compra ${newPO.folio} autorizada y registrada! Lista para enviar por WhatsApp o imprimir.`);
    }
  };

  const handleReceivePO = (poId: string, folio: string) => {
    if (window.confirm(`¿Confirmas que el material de la ${folio} ha llegado físicamente al almacén? Esto sumará las cantidades automáticamente al inventario.`)) {
      receivePurchaseOrderIntoWarehouse(poId);
      try {
        confetti({ particleCount: 90, spread: 80 });
      } catch {}
      alert(`¡Material ingresado exitosamente! El stock de inventario se ha actualizado y se registró el vale de entrada en Almacén.`);
    }
  };

  const filteredPOs = purchaseOrders.filter(po => {
    const matchesStatus = filterStatus === 'todos' || po.status === filterStatus;
    const matchesSearch =
      po.folio.toLowerCase().includes(searchTerm.toLowerCase()) ||
      po.provider.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Encabezado con Logotipo Oficial */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <img
            src="/mallaesalogo.png"
            alt="MALLAESA"
            className="h-12 w-auto object-contain shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = 'https://appdesignproyectos.com/mallaesalogo.png';
            }}
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#898A82]">
                Compras & Suministro de Acero
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 bg-black text-white rounded-full">
                Módulo Oficial
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-black mt-1">
              Órdenes de Compra a Proveedores (OC)
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl leading-relaxed">
              Generación y autorización de pedidos a fabricantes (Ternium, Deacero, tubería, concertinas). Al recibirse en patio, el sistema ingresa automáticamente el material al inventario.
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 px-5 py-3 bg-black hover:bg-stone-800 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>Generar Nueva Orden de Compra</span>
        </button>
      </div>

      {/* Filtros y Métricas Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
            Total Órdenes Registradas
          </span>
          <span className="text-2xl font-black text-black mt-1 block">
            {purchaseOrders.length} <span className="text-xs font-semibold text-stone-400">pedidos</span>
          </span>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
            En Tránsito / Por Recibir
          </span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">
            {purchaseOrders.filter(p => p.status === 'en_camino' || p.status === 'autorizada').length} <span className="text-xs font-semibold text-stone-400">en ruta</span>
          </span>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
            Recibidas en Almacén
          </span>
          <span className="text-2xl font-black text-emerald-700 mt-1 block">
            {purchaseOrders.filter(p => p.status === 'recibida').length} <span className="text-xs font-semibold text-stone-400">ingresadas</span>
          </span>
        </div>
      </div>

      {/* Barra de búsqueda y tabs */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Buscar por folio o proveedor..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg outline-none focus:border-black"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['todos', 'autorizada', 'en_camino', 'recibida'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer whitespace-nowrap ${
                filterStatus === st
                  ? 'bg-black text-white'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Órdenes de Compra */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredPOs.length === 0 ? (
          <div className="col-span-2 bg-white border border-stone-200 rounded-xl p-12 text-center text-stone-500 text-xs">
            No se encontraron órdenes de compra con los filtros seleccionados.
          </div>
        ) : (
          filteredPOs.map(po => {
            const isReceived = po.status === 'recibida';
            const isAuthorized = po.status === 'autorizada' || po.status === 'en_camino';

            return (
              <div
                key={po.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-black transition"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-stone-100 text-black rounded border border-stone-200">
                        {po.folio}
                      </span>
                      <span className="text-[10px] text-stone-500 font-semibold">{po.date}</span>
                    </div>

                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isReceived
                          ? 'bg-emerald-100 text-emerald-800'
                          : po.status === 'en_camino'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {po.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1">
                    <h3 className="font-bold text-base text-black flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-stone-500 shrink-0" />
                      {po.provider}
                    </h3>
                    <p className="text-xs text-stone-500">
                      RFC: <strong>{po.rfc}</strong> • Contacto: {po.contactName || 'Ventas Planta'}
                    </p>
                    {po.deliveryDateEstimated && (
                      <p className="text-xs text-stone-600 flex items-center gap-1 mt-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Fecha de arribo estimada: <strong>{po.deliveryDateEstimated}</strong>
                      </p>
                    )}
                  </div>

                  {/* Partidas de Materiales */}
                  <div className="mt-4 bg-stone-50 rounded-xl p-3 border border-stone-200/70 space-y-2">
                    <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                      Materiales Solicitados ({po.items.length} partidas):
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {po.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between items-center text-xs">
                          <span className="text-stone-700 truncate max-w-[240px]">
                            • {it.quantity} {it.unit} - {it.description}
                          </span>
                          <span className="font-mono font-semibold text-black shrink-0">
                            ${it.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-stone-200 flex justify-between items-center text-xs font-bold text-black">
                      <span>Total Orden (IVA Inc.):</span>
                      <span className="text-sm">${po.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                    </div>
                  </div>

                  {po.notes && (
                    <p className="text-[11px] text-stone-500 italic mt-2">
                      Nota: {po.notes}
                    </p>
                  )}
                </div>

                {/* Acciones */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewPO(po)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-lg transition cursor-pointer border border-stone-200"
                      title="Ver formato oficial para imprimir"
                    >
                      <FileText className="w-3.5 h-3.5 text-stone-600" />
                      <span>Ver Formato OC</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSendWhatsApp(po)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition cursor-pointer shadow-xs"
                      title="Enviar orden de compra a proveedor por WhatsApp"
                    >
                      <Share2 className="w-3.5 h-3.5 text-emerald-200" />
                      <span>Enviar WhatsApp</span>
                    </button>
                  </div>

                  {isAuthorized && (
                    <button
                      type="button"
                      onClick={() => handleReceivePO(po.id, po.folio)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-black hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition cursor-pointer shadow-xs"
                    >
                      <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Dar Entrada a Almacén</span>
                    </button>
                  )}

                  {isReceived && (
                    <span className="text-xs font-bold text-emerald-800 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Ingresado a Almacén
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal para Crear Nueva Orden de Compra (Diseño Intuitivo para Adulto Mayor) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-7 space-y-5 border border-stone-200 max-h-[90vh] overflow-y-auto">
            {/* Encabezado del Modal */}
            <div className="flex justify-between items-start border-b border-stone-200 pb-3">
              <div>
                <span className="text-xs font-bold text-[#898A82] uppercase tracking-wider">
                  MALLAESA S.A. DE C.V. • Departamento de Compras
                </span>
                <h2 className="text-xl font-black text-black mt-0.5">
                  Nueva Orden de Compra (OC)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Seleccione el proveedor, agregue los materiales y envíe la orden directamente por WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-black font-bold text-base cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => handleCreatePO(e, false)} className="space-y-4 text-xs">
              {/* PASO 1: SELECCIÓN DEL PROVEEDOR */}
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-black text-white text-[11px] font-bold flex items-center justify-center">1</span>
                  <h3 className="font-bold text-stone-900 text-xs uppercase tracking-wider">
                    Datos del Proveedor & Destino de WhatsApp:
                  </h3>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Seleccione un Proveedor del Catálogo:
                  </label>
                  <select
                    value={selectedSupplierId}
                    onChange={e => {
                      const id = e.target.value;
                      setSelectedSupplierId(id);
                      if (id === 'otro') {
                        setProvider('');
                        setRfc('');
                        setContactName('');
                        setContactPhone('');
                      } else {
                        const found = suppliers.find(s => s.id === id);
                        if (found) {
                          setProvider(found.commercialName || found.businessName);
                          setRfc(found.rfc || '');
                          setContactName(found.contactName || '');
                          setContactPhone(found.phone || '');
                        }
                      }
                    }}
                    className="w-full p-2.5 bg-white border-2 border-stone-300 rounded-xl font-bold text-sm text-black cursor-pointer"
                  >
                    <option value="">-- Elige un Proveedor de la Lista --</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.commercialName} ({s.businessName}) • Tel: {s.phone || 'Sin tel'}
                      </option>
                    ))}
                    <option value="otro">➕ Escribir otro proveedor no registrado</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Nombre Comercial / Empresa:</label>
                    <input
                      type="text"
                      value={provider}
                      onChange={e => setProvider(e.target.value)}
                      placeholder="Ej. Ternium, Deacero, etc."
                      required
                      className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">RFC del Proveedor:</label>
                    <input
                      type="text"
                      value={rfc}
                      onChange={e => setRfc(e.target.value)}
                      placeholder="Ej. DEA710515NL2"
                      className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Contacto o Asesor:</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={e => setContactName(e.target.value)}
                      placeholder="Nombre del vendedor o ejecutivo"
                      className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-emerald-900 mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Teléfono WhatsApp del Proveedor:</span>
                    </label>
                    <input
                      type="text"
                      value={contactPhone}
                      onChange={e => setContactPhone(e.target.value)}
                      placeholder="Ej. 8134060349 (10 dígitos)"
                      className="w-full p-2 bg-emerald-50 border border-emerald-300 rounded-lg font-bold text-emerald-950 text-xs"
                    />
                    <span className="text-[10px] text-stone-500 mt-0.5 block">
                      Número al que se enviará la orden por WhatsApp al finalizar.
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Fecha Estimada de Entrega Requerida:</label>
                  <input
                    type="date"
                    value={deliveryDateEstimated}
                    onChange={e => setDeliveryDateEstimated(e.target.value)}
                    className="w-full sm:w-60 p-2 bg-white border border-stone-300 rounded-lg font-semibold"
                  />
                </div>
              </div>

              {/* PASO 2: AGREGAR MATERIALES */}
              <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-black text-white text-[11px] font-bold flex items-center justify-center">2</span>
                  <h3 className="font-bold text-stone-900 text-xs uppercase tracking-wider">
                    Materiales a Solicitar:
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-white p-3 rounded-lg border border-stone-200">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-stone-600 mb-1">
                      Seleccionar Material del Almacén:
                    </label>
                    <select
                      value={newItemInvId}
                      onChange={e => {
                        setNewItemInvId(e.target.value);
                        const sel = inventory.find(i => i.id === e.target.value);
                        if (sel) {
                          setNewItemDesc(sel.name);
                          setNewItemUnit(sel.unit);
                          setNewItemCost(sel.unitCost || 0);
                        }
                      }}
                      className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-semibold"
                    >
                      <option value="">-- Selecciona Material --</option>
                      {inventory.map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.name} (Stock: {inv.stock} {inv.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-600 mb-1">Cantidad:</label>
                    <input
                      type="number"
                      min="1"
                      value={newItemQty}
                      onChange={e => setNewItemQty(Number(e.target.value))}
                      className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-600 mb-1">Costo Unitario ($):</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={newItemCost}
                      onChange={e => setNewItemCost(Number(e.target.value))}
                      className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold"
                    />
                  </div>

                  <div className="sm:col-span-4 pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddItemToPO}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-4 h-4 text-emerald-200" />
                      <span>+ Añadir Material a la Lista</span>
                    </button>
                  </div>
                </div>

                {/* Lista de Partidas Añadidas */}
                <div className="space-y-2">
                  <span className="font-bold text-xs text-stone-700 block">
                    Partidas en esta Orden ({items.length}):
                  </span>

                  {items.length === 0 ? (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-center text-amber-900 text-xs">
                      ⚠️ Aún no has agregado materiales a la orden. Selecciona un material arriba y presiona <strong>"+ Añadir Material a la Lista"</strong>.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {items.map(it => (
                        <div key={it.id} className="flex justify-between items-center text-xs bg-white p-2.5 rounded-lg border border-stone-200">
                          <div>
                            <span className="font-bold text-black">{it.quantity} {it.unit}</span> — <span className="font-semibold text-stone-800">{it.description}</span>
                            <span className="text-stone-500 block text-[10px]">C/U: ${it.unitCost.toLocaleString('es-MX')} MXN</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-black text-sm">
                              ${it.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(it.id)}
                              className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                              title="Quitar partida"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* PASO 3: NOTAS Y TOTALES */}
              <div className="space-y-2">
                <label className="block font-bold text-stone-700">Notas o Instrucciones de Entrega:</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Ej. Entrega en patio de maniobras, requiere remisión y certificado de calidad..."
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              {/* Resumen de Totales */}
              <div className="p-3.5 bg-stone-100 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal Compra:</span>
                  <span className="font-bold font-mono">${subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>IVA Trasladado (16%):</span>
                  <span className="font-bold font-mono">${iva.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                </div>
                <div className="flex justify-between font-black text-sm text-black pt-1.5 border-t border-stone-200">
                  <span>TOTAL ORDEN DE COMPRA:</span>
                  <span className="font-mono text-base">${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>

                <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 bg-black hover:bg-stone-800 text-white font-bold rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-stone-300" />
                    <span>Solo Guardar Orden</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleCreatePO(e, true)}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4 text-emerald-200" />
                    <span>Guardar y Enviar por WhatsApp</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Previsualización Formal de la OC */}
      {previewPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:p-0 print:bg-white print:fixed print:inset-0">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 sm:p-7 space-y-4 border border-stone-200 print:shadow-none print:border-none print:max-w-none my-auto">
            <div className="flex justify-between items-start border-b border-stone-200 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/mallaesalogo.png"
                  alt="MALLAESA"
                  className="h-10 w-auto object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = 'https://appdesignproyectos.com/mallaesalogo.png';
                  }}
                />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#898A82]">
                    ORDEN DE COMPRA OFICIAL • MALLAESA
                  </span>
                  <h3 className="text-lg font-black text-black">
                    {previewPO.folio}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setPreviewPO(null)}
                className="text-stone-400 hover:text-black font-bold text-sm cursor-pointer p-1 print:hidden"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-stone-50 rounded-xl text-xs space-y-1 font-mono">
              <p><strong>Comprador:</strong> MALLA INDUSTRIAL Y RESIDENCIAL S.A. DE C.V. (MIR120405H72)</p>
              <p><strong>Proveedor:</strong> {previewPO.provider} ({previewPO.rfc})</p>
              <p><strong>Contacto / WhatsApp:</strong> {previewPO.contactName || 'Ventas'} • {previewPO.contactPhone || 'Sin teléfono'}</p>
              <p><strong>Fecha Emisión:</strong> {previewPO.date}</p>
              <p><strong>Fecha Entrega Estimada:</strong> {previewPO.deliveryDateEstimated || 'A convenir'}</p>
              <p><strong>Estatus:</strong> {previewPO.status.toUpperCase()}</p>
              <p><strong>Autorizó:</strong> {previewPO.approvedBy || 'Dirección General'}</p>
            </div>

            <div className="space-y-1.5 text-xs max-h-48 overflow-y-auto">
              <span className="font-bold block text-stone-700">Partidas Solicitadas:</span>
              {previewPO.items.map((it, idx) => (
                <div key={idx} className="flex justify-between py-1.5 border-b border-stone-100">
                  <span className="font-semibold text-stone-800">{it.quantity} {it.unit} • {it.description}</span>
                  <span className="font-bold font-mono">${it.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-stone-200 pt-2 flex justify-between font-black text-sm text-black">
              <span>Total Orden de Compra:</span>
              <span className="font-mono text-base">${previewPO.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-stone-200 print:hidden">
              <button
                type="button"
                onClick={() => handleSendWhatsApp(previewPO)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Enviar por WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer border border-stone-200"
              >
                <Printer className="w-3.5 h-3.5 text-stone-600" />
                <span>Imprimir / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewPO(null)}
                className="px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
