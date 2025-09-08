import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { perfumesAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { PlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const Perfumes = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingPerfume, setEditingPerfume] = useState(null);
  const [sellingPerfume, setSellingPerfume] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');

  const queryClient = useQueryClient();

  const { data: perfumes, isLoading } = useQuery(
    ['perfumes', { search: searchTerm, brand: selectedBrand }],
    () => perfumesAPI.getPerfumes({ search: searchTerm, brand: selectedBrand })
  );

  const { data: brands } = useQuery(
    'perfume-brands',
    () => perfumesAPI.getBrands()
  );

  const createMutation = useMutation(perfumesAPI.createPerfume, {
    onSuccess: () => {
      queryClient.invalidateQueries('perfumes');
      toast.success('Perfume creado exitosamente');
      setShowForm(false);
    },
    onError: (error) => {
      console.error('Error creando perfume:', error);
      toast.error(error.response?.data?.error || 'Error al crear perfume');
    }
  });

  const updateMutation = useMutation(
    ({ id, data }) => perfumesAPI.updatePerfume(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('perfumes');
        toast.success('Perfume actualizado exitosamente');
        setShowForm(false);
        setEditingPerfume(null);
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Error al actualizar perfume');
      }
    }
  );

  const deleteMutation = useMutation(perfumesAPI.deletePerfume, {
    onSuccess: () => {
      queryClient.invalidateQueries('perfumes');
      toast.success('Perfume eliminado exitosamente');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al eliminar perfume');
    }
  });

  const sellMutation = useMutation(perfumesAPI.sellPerfume, {
    onSuccess: () => {
      queryClient.invalidateQueries('perfumes');
      setSellingPerfume(null);
      toast.success('Perfume marcado como vendido exitosamente');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al marcar como vendido');
    }
  });

  const handleEdit = (perfume) => {
    setEditingPerfume(perfume);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este perfume?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Perfumes</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona tu catálogo de perfumes
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Nuevo Perfume
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">Buscar</label>
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  className="input pl-10"
                  placeholder="Buscar por nombre..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="label">Marca</label>
              <select
                className="input"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
              >
                <option value="">Todas las marcas</option>
                {brands?.data?.brands?.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Perfumes Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Catálogo de Perfumes ({perfumes?.data?.pagination?.total || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">Perfume</th>
                  <th className="table-header-cell">Costos</th>
                  <th className="table-header-cell">Tracking</th>
                  <th className="table-header-cell">Estado</th>
                  <th className="table-header-cell">Precio Sugerido</th>
                  <th className="table-header-cell">Acciones</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {perfumes?.data?.perfumes?.map((perfume) => {
                  const totalCostBs = (parseFloat(perfume.price_usd || 0) + parseFloat(perfume.shipping_usa_to_bolivia_usd || 0)) * parseFloat(perfume.usdt_to_bs_rate || 0);
                  const suggestedPrice = totalCostBs * 1.5; // 50% de ganancia
                  
                  return (
                    <tr key={perfume.id}>
                      <td className="table-cell">
                        <div>
                          <div className="font-medium text-gray-900">{perfume.name}</div>
                          <div className="text-sm text-gray-500">{perfume.brand} • {perfume.size_ml}ml</div>
                          {perfume.description && (
                            <div className="text-xs text-gray-400 mt-1">{perfume.description}</div>
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="text-sm">
                          <div className="font-medium">USD: ${(parseFloat(perfume.price_usd || 0) + parseFloat(perfume.shipping_usa_to_bolivia_usd || 0)).toFixed(2)}</div>
                          <div className="text-gray-600">Bs: {totalCostBs.toFixed(2)}</div>
                          <div className="text-xs text-gray-500">TC: {perfume.usdt_to_bs_rate}</div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="text-sm">
                          {perfume.tracking_number ? (
                            <div className="font-mono text-xs bg-gray-100 px-2 py-1 rounded mb-1">
                              {perfume.tracking_number}
                            </div>
                          ) : (
                            <div className="text-gray-400 text-xs">Sin tracking</div>
                          )}
                          {perfume.shipping_company && (
                            <div className="text-gray-600 text-xs">{perfume.shipping_company}</div>
                          )}
                          <div className="flex space-x-1 mt-2">
                            {perfume.payment_photo_url && (
                              <div className="w-8 h-8 bg-green-100 rounded flex items-center justify-center">
                                <span className="text-xs text-green-600">💰</span>
                              </div>
                            )}
                            {perfume.perfume_photo_url && (
                              <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                                <span className="text-xs text-blue-600">📸</span>
                              </div>
                            )}
                            {perfume.receipt_photo_url && (
                              <div className="w-8 h-8 bg-purple-100 rounded flex items-center justify-center">
                                <span className="text-xs text-purple-600">🧾</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        {perfume.is_sold ? (
                          <div>
                            <span className="badge badge-success">Vendido</span>
                            {perfume.sale_price_bs && (
                              <div className="text-xs text-gray-500 mt-1">
                                Bs {parseFloat(perfume.sale_price_bs).toFixed(2)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="badge badge-info">Disponible</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="text-sm font-medium text-gray-900">
                          Bs {suggestedPrice.toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500">
                          +50% ganancia
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex flex-col space-y-1">
                          <button
                            onClick={() => handleEdit(perfume)}
                            className="text-primary-600 hover:text-primary-900 text-xs"
                          >
                            Editar
                          </button>
                          {!perfume.is_sold && (
                            <button
                              onClick={() => setSellingPerfume(perfume)}
                              className="text-green-600 hover:text-green-900 text-xs"
                            >
                              Marcar Vendido
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(perfume.id)}
                            className="text-danger-600 hover:text-danger-900 text-xs"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <PerfumeForm
          perfume={editingPerfume}
          onClose={() => {
            setShowForm(false);
            setEditingPerfume(null);
          }}
          onSubmit={editingPerfume ? updateMutation.mutate : createMutation.mutate}
          loading={createMutation.isLoading || updateMutation.isLoading}
        />
      )}

      {/* Modal de Venta */}
      {sellingPerfume && (
        <SellPerfumeModal
          perfume={sellingPerfume}
          onClose={() => setSellingPerfume(null)}
          onSubmit={(sale_price_bs) => {
            sellMutation.mutate({ id: sellingPerfume.id, sale_price_bs });
          }}
          loading={sellMutation.isLoading}
        />
      )}
    </div>
  );
};

// Perfume Form Component
const PerfumeForm = ({ perfume, onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    name: perfume?.name || '',
    brand: perfume?.brand || '',
    size_ml: perfume?.size_ml || '',
    description: perfume?.description || '',
    // Costos del perfume
    price_usd: perfume?.price_usd || '',
    shipping_usa_to_bolivia_usd: perfume?.shipping_usa_to_bolivia_usd || '',
    usdt_to_bs_rate: perfume?.usdt_to_bs_rate || '',
    // Tracking y fotos
    tracking_number: perfume?.tracking_number || '',
    shipping_company: perfume?.shipping_company || '',
    shipping_address: perfume?.shipping_address || ''
  });

  const [selectedFiles, setSelectedFiles] = useState({
    payment_photo: null,
    perfume_photo: null,
    receipt_photo: null
  });

  const [base64Images, setBase64Images] = useState({
    payment_photo: null,
    perfume_photo: null,
    receipt_photo: null
  });

  const [processingImages, setProcessingImages] = useState({
    payment_photo: false,
    perfume_photo: false,
    receipt_photo: false
  });

  const compressImage = (file, maxWidth = 400, quality = 0.5) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calcular nuevas dimensiones manteniendo proporción
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Dibujar imagen redimensionada
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convertir a Base64 con compresión
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileChange = async (field, file) => {
    if (file) {
      setProcessingImages(prev => ({ ...prev, [field]: true }));
      
      try {
        // Comprimir imagen antes de convertir a Base64
        const compressedBase64 = await compressImage(file);
        
        setBase64Images(prev => ({
          ...prev,
          [field]: compressedBase64
        }));
        setSelectedFiles(prev => ({
          ...prev,
          [field]: file
        }));
      } catch (error) {
        console.error('Error al procesar imagen:', error);
        // Fallback: usar imagen original sin comprimir
        const reader = new FileReader();
        reader.onload = (e) => {
          setBase64Images(prev => ({
            ...prev,
            [field]: e.target.result
          }));
        };
        reader.readAsDataURL(file);
        setSelectedFiles(prev => ({
          ...prev,
          [field]: file
        }));
      } finally {
        setProcessingImages(prev => ({ ...prev, [field]: false }));
      }
    } else {
      setSelectedFiles(prev => ({
        ...prev,
        [field]: null
      }));
      setBase64Images(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Crear objeto con todos los datos incluyendo Base64
    const submitData = {
      ...formData,
      ...base64Images
    };
    
    console.log('Datos del formulario:', formData);
    console.log('Imágenes Base64:', base64Images);
    console.log('Datos a enviar:', submitData);
    
    if (perfume) {
      onSubmit({ id: perfume.id, data: submitData });
    } else {
      onSubmit(submitData);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {perfume ? 'Editar Perfume' : 'Nuevo Perfume'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Información básica */}
            <div className="border-b pb-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">Información Básica</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Nombre</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="label">Marca</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.brand}
                    onChange={(e) => setFormData({...formData, brand: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="label">Tamaño (ml)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="input"
                    value={formData.size_ml}
                    onChange={(e) => setFormData({...formData, size_ml: e.target.value})}
                  />
                </div>
                <div>
                  <label className="label">Descripción</label>
                  <textarea
                    className="input"
                    rows="2"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Costos en USA */}
            <div className="border-b pb-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">Costos en USA (USD)</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Precio del Perfume (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="input"
                    value={formData.price_usd}
                    onChange={(e) => setFormData({...formData, price_usd: e.target.value})}
                  />
                </div>
                <div>
                  <label className="label">Envío USA → Bolivia (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="input"
                    value={formData.shipping_usa_to_bolivia_usd}
                    onChange={(e) => setFormData({...formData, shipping_usa_to_bolivia_usd: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Tipo de Cambio */}
            <div className="border-b pb-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">Tipo de Cambio</h4>
              <div>
                <label className="label">Tipo Cambio USDT/BS (1 USDT = X Bs)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="input"
                  value={formData.usdt_to_bs_rate}
                  onChange={(e) => setFormData({...formData, usdt_to_bs_rate: e.target.value})}
                  placeholder="Ej: 13.2"
                />
                <p className="text-xs text-gray-500 mt-1">
                  El precio al que compraste los USDT en bolivianos
                </p>
              </div>
            </div>

            {/* Tracking y Fotos */}
            <div className="border-b pb-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">Tracking y Documentación</h4>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="label">Número de Tracking</label>
                  <input
                    type="text"
                    className="input"
                    value={formData.tracking_number}
                    onChange={(e) => setFormData({...formData, tracking_number: e.target.value})}
                    placeholder="Ej: 1Z999AA1234567890"
                  />
                </div>
                <div>
                  <label className="label">Compañía de Envío</label>
                  <input
                    type="text"
                    className="input"
                    value={formData.shipping_company}
                    onChange={(e) => setFormData({...formData, shipping_company: e.target.value})}
                    placeholder="Ej: FedEx, DHL, UPS"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="label">Dirección de Envío</label>
                <textarea
                  className="input"
                  rows="3"
                  value={formData.shipping_address}
                  onChange={(e) => setFormData({...formData, shipping_address: e.target.value})}
                  placeholder="Dirección completa donde se envió el paquete"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">Foto del Pago</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={(e) => handleFileChange('payment_photo', e.target.files[0])}
                    disabled={processingImages.payment_photo}
                  />
                  {processingImages.payment_photo && (
                    <p className="text-xs text-blue-600 mt-1">⏳ Procesando imagen...</p>
                  )}
                  {selectedFiles.payment_photo && !processingImages.payment_photo && (
                    <div className="mt-2">
                      <p className="text-xs text-green-600">✅ {selectedFiles.payment_photo.name}</p>
                      {base64Images.payment_photo && (
                        <img 
                          src={base64Images.payment_photo} 
                          alt="Vista previa" 
                          className="w-16 h-16 object-cover rounded mt-1"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="label">Foto del Perfume</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={(e) => handleFileChange('perfume_photo', e.target.files[0])}
                    disabled={processingImages.perfume_photo}
                  />
                  {processingImages.perfume_photo && (
                    <p className="text-xs text-blue-600 mt-1">⏳ Procesando imagen...</p>
                  )}
                  {selectedFiles.perfume_photo && !processingImages.perfume_photo && (
                    <div className="mt-2">
                      <p className="text-xs text-green-600">✅ {selectedFiles.perfume_photo.name}</p>
                      {base64Images.perfume_photo && (
                        <img 
                          src={base64Images.perfume_photo} 
                          alt="Vista previa" 
                          className="w-16 h-16 object-cover rounded mt-1"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="label">Foto del Recibo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input"
                    onChange={(e) => handleFileChange('receipt_photo', e.target.files[0])}
                    disabled={processingImages.receipt_photo}
                  />
                  {processingImages.receipt_photo && (
                    <p className="text-xs text-blue-600 mt-1">⏳ Procesando imagen...</p>
                  )}
                  {selectedFiles.receipt_photo && !processingImages.receipt_photo && (
                    <div className="mt-2">
                      <p className="text-xs text-green-600">✅ {selectedFiles.receipt_photo.name}</p>
                      {base64Images.receipt_photo && (
                        <img 
                          src={base64Images.receipt_photo} 
                          alt="Vista previa" 
                          className="w-16 h-16 object-cover rounded mt-1"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Cálculo automático */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="text-md font-semibold text-blue-900 mb-2">Cálculo Automático</h4>
              <div className="text-sm text-blue-800">
                <p><strong>Costo Total USD:</strong> ${(parseFloat(formData.price_usd || 0) + parseFloat(formData.shipping_usa_to_bolivia_usd || 0)).toFixed(2)}</p>
                <p><strong>Costo Total Bs:</strong> Bs {((parseFloat(formData.price_usd || 0) + parseFloat(formData.shipping_usa_to_bolivia_usd || 0)) * parseFloat(formData.usdt_to_bs_rate || 0)).toFixed(2)}</p>
                <p className="text-xs text-blue-600 mt-2">
                  Fórmula: (Precio USD + Envío USA) × Tipo Cambio USDT/BS
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-outline"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Guardando...' : (perfume ? 'Actualizar' : 'Crear')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Sell Perfume Modal Component
const SellPerfumeModal = ({ perfume, onClose, onSubmit, loading }) => {
  const [salePrice, setSalePrice] = useState('');

  const totalCostBs = (parseFloat(perfume.price_usd || 0) + parseFloat(perfume.shipping_usa_to_bolivia_usd || 0)) * parseFloat(perfume.usdt_to_bs_rate || 0);
  const suggestedPrice = totalCostBs * 1.5;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (salePrice && parseFloat(salePrice) > 0) {
      onSubmit(parseFloat(salePrice));
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Marcar como Vendido
          </h3>
          
          <div className="mb-4 p-3 bg-gray-50 rounded">
            <div className="text-sm text-gray-600">
              <div className="font-medium">{perfume.name} - {perfume.brand}</div>
              <div>Costo total: Bs {totalCostBs.toFixed(2)}</div>
              <div className="text-green-600 font-medium">Precio sugerido: Bs {suggestedPrice.toFixed(2)} (+50%)</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Precio de Venta (Bs)</label>
              <input
                type="number"
                step="0.01"
                required
                className="input"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder={suggestedPrice.toFixed(2)}
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-outline"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Guardando...' : 'Marcar Vendido'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Perfumes;

