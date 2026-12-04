import React, { useState, useMemo } from 'react';
import { useMallaesa } from '../context/MallaesaContext';
import { FieldExpense } from '../types';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Camera,
  Image as ImageIcon,
  DollarSign,
  Calendar,
  User,
  Building,
  FileText,
  CreditCard,
  Edit,
  Trash2,
  Eye,
  X,
  Upload
} from 'lucide-react';

interface FieldExpensesViewProps {
  allowCrewRegisterOnly?: boolean;
}

export const FieldExpensesView: React.FC<FieldExpensesViewProps> = ({ allowCrewRegisterOnly = false }) => {
  const {
    fieldExpenses,
    addFieldExpense,
    updateFieldExpense,
    deleteFieldExpense,
    projects,
    currentUser
  } = useMallaesa();

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | FieldExpense['status']>('todos');
  const [methodFilter, setMethodFilter] = useState<string>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todos');

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<FieldExpense | null>(null);
  const [viewingPhotoUrl, setViewingPhotoUrl] = useState<string | null>(null);
  const [reconcilingExpense, setReconcilingExpense] = useState<FieldExpense | null>(null);
  const [reconcileInvoiceNumber, setReconcileInvoiceNumber] = useState('');

  // Formulario
  const initialForm = {
    date: new Date().toISOString().split('T')[0],
    concept: '',
    category: 'combustibles' as FieldExpense['category'],
    paymentMethod: 'efectivo' as FieldExpense['paymentMethod'],
    amount: 0,
    registeredBy: currentUser?.fullName || 'Supervisor de Campo',
    projectId: '',
    receiptPhotoUrl: '',
    notes: '',
    status: 'pendiente_cotejo' as FieldExpense['status'],
    invoiceNumber: ''
  };

  const [formData, setFormData] = useState(initialForm);

  // Abrir modal de creación
  const handleOpenCreate = () => {
    setFormData({
      ...initialForm,
      registeredBy: currentUser?.fullName || 'Supervisor de Campo'
    });
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edición
  const handleOpenEdit = (exp: FieldExpense) => {
    setEditingExpense(exp);
    setFormData({
      date: exp.date,
      concept: exp.concept,
      category: exp.category,
      paymentMethod: exp.paymentMethod,
      amount: exp.amount,
      registeredBy: exp.registeredBy,
      projectId: exp.projectId || '',
      receiptPhotoUrl: exp.receiptPhotoUrl || '',
      notes: exp.notes || '',
      status: exp.status,
      invoiceNumber: exp.invoiceNumber || ''
    });
    setIsModalOpen(true);
  };

  // Guardar formulario
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.concept || formData.amount <= 0) {
      alert('Ingresa un concepto válido y un monto mayor a cero.');
      return;
    }

    if (editingExpense) {
      updateFieldExpense(editingExpense.id, {
        ...formData,
        amount: Number(formData.amount)
      });
      alert('Gasto de campo actualizado con éxito.');
    } else {
      addFieldExpense({
        ...formData,
        amount: Number(formData.amount)
      });
      alert('Gasto registrado con éxito para cotejo a fin de mes.');
    }

    setIsModalOpen(false);
    setEditingExpense(null);
  };

  // Cotejar con Factura
  const handleReconcileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcilingExpense) return;
    updateFieldExpense(reconcilingExpense.id, {
      status: 'cotejado',
      invoiceNumber: reconcileInvoiceNumber.trim().toUpperCase()
    });
    setReconcilingExpense(null);
    setReconcileInvoiceNumber('');
    alert('Gasto marcado como cotejado con factura SAT.');
  };

  // Manejador de carga de foto simulada / base64
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, receiptPhotoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Filtrado
  const filteredExpenses = useMemo(() => {
    return fieldExpenses.filter(e => {
      const matchesSearch =
        e.concept.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.folio.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.registeredBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.invoiceNumber && e.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === 'todos' || e.status === statusFilter;
      const matchesMethod = methodFilter === 'todos' || e.paymentMethod === methodFilter;
      const matchesCat = categoryFilter === 'todos' || e.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesMethod && matchesCat;
    });
  }, [fieldExpenses, searchTerm, statusFilter, methodFilter, categoryFilter]);

  // Totales
  const totalAmount = useMemo(() => {
    return fieldExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [fieldExpenses]);

  const pendingReconciliation = useMemo(() => {
    return fieldExpenses.filter(e => e.status === 'pendiente_cotejo');
  }, [fieldExpenses]);

  const totalPendingAmount = useMemo(() => {
    return pendingReconciliation.reduce((sum, e) => sum + e.amount, 0);
  }, [pendingReconciliation]);

  const reconciledCount = useMemo(() => {
    return fieldExpenses.filter(e => e.status === 'cotejado').length;
  }, [fieldExpenses]);

  const CATEGORY_NAMES: Record<string, string> = {
    combustible: 'Combustible & Gasolina',
    combustibles: 'Combustibles & Gasolina',
    material_menor: 'Material Menor de Instalación',
    comidas_viaticos: 'Comidas & Viáticos',
    alimentos_viaticos: 'Comidas & Viáticos',
    peajes: 'Peajes & Casetas',
    herramientas: 'Herramientas de Mano',
    ferreteria_urgente: 'Ferretería Urgente',
    materiales_campo: 'Materiales en Campo',
    fletes_maniobras: 'Fletes & Casetas',
    otro: 'Otros Gastos',
    otros: 'Otros Gastos'
  };

  const METHOD_NAMES: Record<FieldExpense['paymentMethod'], string> = {
    efectivo: 'Efectivo',
    transferencia: 'Transferencia SPEI',
    tarjeta_debito: 'Tarjeta de Débito',
    cheque: 'Cheque'
  };

  return (
    <div className="space-y-6">
      {/* Cabecera Principal */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <Receipt className="w-6 h-6" />
            </span>
            <div>
              <h2 className="text-xl font-black text-black">
                Registro de Pagos en Campo & Gastos Mensuales
              </h2>
              <p className="text-xs text-stone-500 font-medium">
                Sube comprobantes y tickets en tiempo real para cotejo de facturas a fin de mes.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-5 py-2.5 bg-black hover:bg-stone-800 text-white rounded-xl font-bold text-xs shadow-xs transition flex items-center gap-2 self-start md:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>+ Registrar Pago / Gasto</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
            Total Gastos Registrados
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-black">
              ${totalAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-stone-500">{fieldExpenses.length} pagos</span>
          </div>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
              Pendientes de Cotejo
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-amber-950">
              ${totalPendingAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 bg-amber-200 text-amber-900 rounded-full">
              {pendingReconciliation.length} pendientes
            </span>
          </div>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
              Cotejados con Factura
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-emerald-950">
              {reconciledCount}
            </span>
            <span className="text-xs font-bold text-emerald-700">Comprobados SAT</span>
          </div>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider block">
            Cierre de Mes
          </span>
          <p className="text-xs text-stone-600 mt-2 font-medium">
            Permite cotejar tickets de efectivo, débito o SPEI contra facturas de proveedores para deducibilidad.
          </p>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por concepto, folio, responsable o no. de factura..."
              className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-black focus:bg-white focus:outline-hidden focus:border-black"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-800"
            >
              <option value="todos">Todos los estatus</option>
              <option value="pendiente_cotejo">Pendientes de Cotejo</option>
              <option value="cotejado">Cotejados (Con Factura)</option>
              <option value="observacion">Con Observación</option>
            </select>

            <select
              value={methodFilter}
              onChange={e => setMethodFilter(e.target.value)}
              className="p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-800"
            >
              <option value="todos">Todos los métodos</option>
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia SPEI</option>
              <option value="tarjeta_debito">Tarjeta de Débito</option>
              <option value="cheque">Cheque</option>
            </select>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-800"
            >
              <option value="todos">Todas las categorías</option>
              <option value="combustibles">Combustibles</option>
              <option value="alimentos_viaticos">Comidas / Viáticos</option>
              <option value="ferreteria_urgente">Ferretería Urgente</option>
              <option value="materiales_campo">Materiales Campo</option>
              <option value="fletes_maniobras">Fletes y Casetas</option>
              <option value="otros">Otros</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de Gastos */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-3">
          <Receipt className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-bold text-stone-700 text-sm">No se encontraron gastos registrados</h3>
          <p className="text-xs text-stone-500">
            Ajusta los filtros o registra un nuevo comprobante de pago o gasto en campo.
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition"
          >
            + Registrar Gasto
          </button>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-100 text-stone-600 font-bold border-b border-stone-200 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Folio / Fecha</th>
                  <th className="py-3 px-4">Concepto / Categoría</th>
                  <th className="py-3 px-4">Registrado Por / Obra</th>
                  <th className="py-3 px-4">Método</th>
                  <th className="py-3 px-4 text-right">Monto</th>
                  <th className="py-3 px-4 text-center">Ticket / Comprobante</th>
                  <th className="py-3 px-4 text-center">Estatus Cotejo</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredExpenses.map(expense => {
                  return (
                    <tr key={expense.id} className="hover:bg-stone-50 transition">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-black block">{expense.folio}</span>
                        <span className="text-stone-500 text-[11px] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {expense.date}
                        </span>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <span className="font-bold text-black block">{expense.concept}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full inline-block mt-0.5">
                          {CATEGORY_NAMES[expense.category] || expense.category}
                        </span>
                        {expense.notes && (
                          <p className="text-[11px] text-stone-500 italic mt-0.5 line-clamp-1">{expense.notes}</p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-stone-800 flex items-center gap-1">
                          <User className="w-3 h-3 text-stone-400" />
                          {expense.registeredBy}
                        </span>
                        {expense.projectId && (
                          <span className="text-[10px] text-stone-500 font-mono block mt-0.5">
                            Obra: {projects.find(p => p.id === expense.projectId)?.clientName || expense.projectId}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-stone-700 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                          {METHOD_NAMES[expense.paymentMethod] || expense.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-black text-black text-sm">
                        ${expense.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {expense.receiptPhotoUrl ? (
                          <button
                            onClick={() => setViewingPhotoUrl(expense.receiptPhotoUrl || null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-lg text-[11px] transition cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Ver Ticket</span>
                          </button>
                        ) : (
                          <span className="text-stone-400 text-[10px] italic">Sin foto</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {expense.status === 'cotejado' ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Cotejado
                            </span>
                            {expense.invoiceNumber && (
                              <span className="text-[9px] font-mono text-stone-500 mt-0.5">
                                Factura: {expense.invoiceNumber}
                              </span>
                            )}
                          </div>
                        ) : expense.status === 'observacion' ? (
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-800 font-bold rounded-full text-[10px] flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Observación
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded-full text-[10px] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Pendiente Cotejo
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {expense.status !== 'cotejado' && (
                            <button
                              onClick={() => {
                                setReconcilingExpense(expense);
                                setReconcileInvoiceNumber('');
                              }}
                              title="Cotejar con Factura SAT"
                              className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEdit(expense)}
                            title="Editar gasto"
                            className="p-1.5 text-stone-400 hover:text-black rounded-lg transition cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              if (confirm(`¿Eliminar registro de gasto ${expense.folio}?`)) {
                                deleteFieldExpense(expense.id);
                              }
                            }}
                            title="Eliminar gasto"
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR / EDITAR GASTO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 my-auto animate-fade-in">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-black text-black flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-emerald-700" />
                  <span>{editingExpense ? 'Editar Gasto de Campo' : 'Registrar Gasto de Campo / Pago en Sitio'}</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Registra compras en efectivo, transferencias o débito y adjunta foto del ticket.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-black rounded-lg transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Fecha del Gasto *:</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Monto Pagado ($ MXN) *:</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={formData.amount || ''}
                    onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                    placeholder="0.00"
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-mono font-bold text-base text-black"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Concepto del Gasto *:</label>
                <input
                  type="text"
                  required
                  value={formData.concept}
                  onChange={e => setFormData({ ...formData, concept: e.target.value })}
                  placeholder="Ej. Carga de gasolina Camioneta NP300 / Compra de taquetes y brocas"
                  className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Categoría:</label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                  >
                    <option value="combustibles">Combustibles & Gasolina</option>
                    <option value="alimentos_viaticos">Comidas & Viáticos</option>
                    <option value="ferreteria_urgente">Ferretería Urgente</option>
                    <option value="materiales_campo">Materiales en Campo</option>
                    <option value="fletes_maniobras">Fletes & Casetas</option>
                    <option value="otros">Otros Gastos</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Forma de Pago:</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value as any })}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia SPEI</option>
                    <option value="tarjeta_debito">Tarjeta de Débito</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Registrado Por:</label>
                  <input
                    type="text"
                    required
                    value={formData.registeredBy}
                    onChange={e => setFormData({ ...formData, registeredBy: e.target.value })}
                    placeholder="Nombre del supervisor o chofer"
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">Proyecto / Obra Vinculada (Opcional):</label>
                  <select
                    value={formData.projectId}
                    onChange={e => setFormData({ ...formData, projectId: e.target.value })}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg text-black font-semibold"
                  >
                    <option value="">Gasto General / Administrativo</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.folio} - {p.clientName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subir Comprobante / Ticket */}
              <div className="space-y-2 pt-1">
                <label className="block font-bold text-stone-700">Foto del Ticket / Factura / Comprobante:</label>
                <div className="border-2 border-dashed border-stone-300 rounded-xl p-4 text-center hover:border-black transition">
                  {formData.receiptPhotoUrl ? (
                    <div className="space-y-2">
                      <img
                        src={formData.receiptPhotoUrl}
                        alt="Comprobante"
                        className="max-h-40 mx-auto rounded-lg object-contain shadow-xs border border-stone-200"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, receiptPhotoUrl: '' })}
                        className="text-xs font-bold text-rose-600 hover:underline"
                      >
                        Quitar foto
                      </button>
                    </div>
                  ) : (
                    <div>
                      <Camera className="w-8 h-8 text-stone-400 mx-auto mb-1" />
                      <p className="text-xs font-semibold text-stone-700">Toma una foto o sube el ticket</p>
                      <p className="text-[10px] text-stone-400 mb-2">JPG, PNG o comprobante digital</p>
                      <label className="inline-block px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-lg cursor-pointer transition text-xs">
                        Seleccionar Archivo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Estatus de Cotejo:</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-semibold text-black"
                  >
                    <option value="pendiente_cotejo">Pendiente de Cotejo</option>
                    <option value="cotejado">Cotejado con Factura</option>
                    <option value="observacion">Con Observación</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">No. Factura SAT (si ya existe):</label>
                  <input
                    type="text"
                    value={formData.invoiceNumber || ''}
                    onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value.toUpperCase() })}
                    placeholder="Ej. FAC-99201"
                    className="w-full p-2 bg-white border border-stone-300 rounded-lg font-mono font-bold text-black"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Notas u Observaciones:</label>
                <textarea
                  rows={2}
                  value={formData.notes || ''}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Detalles adicionales, proveedor donde se compró, kilometraje, etc."
                  className="w-full p-2 bg-white border border-stone-300 rounded-lg text-black"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 text-stone-700 font-bold rounded-xl hover:bg-stone-200 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black hover:bg-stone-800 text-white font-bold rounded-xl transition cursor-pointer"
                >
                  {editingExpense ? 'Guardar Cambios' : 'Registrar Gasto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL COTEJAR CON FACTURA */}
      {reconcilingExpense && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-black text-black text-sm flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Cotejo de Gasto con Factura SAT
              </h3>
              <button
                onClick={() => setReconcilingExpense(null)}
                className="p-1 text-stone-400 hover:text-black rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs space-y-1">
              <p><strong className="text-black">{reconcilingExpense.folio}</strong> - {reconcilingExpense.concept}</p>
              <p className="text-stone-600">Monto: <strong>${reconcilingExpense.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</strong></p>
              <p className="text-stone-600">Método: {METHOD_NAMES[reconcilingExpense.paymentMethod]}</p>
            </div>

            <form onSubmit={handleReconcileSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Ingresa Folio / No. de Factura Proveedor (CFDI):
                </label>
                <input
                  type="text"
                  required
                  value={reconcileInvoiceNumber}
                  onChange={e => setReconcileInvoiceNumber(e.target.value)}
                  placeholder="Ej. A-48201 / F-9021"
                  className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-mono font-bold text-black"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReconcilingExpense(null)}
                  className="px-3 py-1.5 bg-stone-100 font-bold rounded-lg text-stone-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg"
                >
                  Confirmar Cotejo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VER FOTO DE TICKET */}
      {viewingPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingPhotoUrl(null)}
        >
          <div className="max-w-2xl w-full bg-white rounded-2xl p-4 shadow-2xl space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-stone-800 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-emerald-700" />
                Comprobante de Gasto en Campo
              </span>
              <button
                onClick={() => setViewingPhotoUrl(null)}
                className="p-1 text-stone-400 hover:text-black rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={viewingPhotoUrl}
              alt="Comprobante en grande"
              className="w-full max-h-[75vh] object-contain rounded-xl border border-stone-200"
            />
          </div>
        </div>
      )}
    </div>
  );
};
