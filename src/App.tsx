// src/App.tsx
// CRUDA — Landing Page Comercial Minimalista, E-Commerce y Experiencia 3D/AR
// Rediseño arquitectónico enfocado en: Colección, Visualizador 3D/STL, Fabricación y Compra Directa/WhatsApp.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  ArrowUpRight,
  Trash2,
  Plus,
  Minus,
  X,
  MessageSquare,
  Mail,
  Sparkles,
  Box,
  ShieldCheck,
  Truck,
  ArrowRight,
  Image as ImageIcon,
  Eye,
} from 'lucide-react';
import {
  PERMANENT_COLLECTION,
  FINISH_COLORS,
  CatalogProduct,
  FinishColorOption,
} from './data/catalogData';
import { ArchitecturalRender } from './components/ArchitecturalRender';
import { Interactive3DLab, ServerStlMatera } from './components/Interactive3DLab';
import { StlViewer } from './components/StlViewer';
import { CrudaAiChatDrawer } from './components/CrudaAiChatDrawer';

const WHATSAPP_PHONE = '573043895930';
const CONTACT_EMAIL = 'crudacrd@gmail.com';

const MODAL_3D_BACKGROUNDS = [
  { id: 'grid-dark', name: 'Estudio', imageUrl: '' },
  { id: 'studio-dark', name: 'Pizarra', imageUrl: '/bg-studio-dark.jpg' },
  { id: 'interior-warm', name: 'Sala', imageUrl: '/bg-interior-warm.jpg' },
  { id: 'terrace-garden', name: 'Terraza', imageUrl: '/bg-terrace-garden.jpg' },
  { id: 'loft-brick', name: 'Loft', imageUrl: '/bg-loft-brick.jpg' },
] as const;

interface CartItem {
  cartItemId: string;
  productId: string;
  sku: string;
  name: string;
  size: 'S' | 'M' | 'L';
  finish: string;
  colorHex: string;
  unitPrice: number;
  quantity: number;
  isCustomStl?: boolean;
  leadTimeDays: number;
}

interface OrderResponse {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  taxIncluded: number;
  total: number;
  shippingMethod: string;
  paymentMethod: string;
  paymentReference: string;
  createdAt: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
  };
  items: Array<{
    sku: string;
    name: string;
    size: string;
    finish: string;
    unitPrice: number;
    quantity: number;
  }>;
  history: Array<{
    fromStatus: string | null;
    toStatus: string;
    changedBy: string;
    note: string;
    timestamp: string;
  }>;
}

const SHIPPING_ZONES = [
  { id: 'BOGOTA', label: 'Bogotá D.C. y Sabana (Huacal Estructural)', cost: 25000, eta: '2–3 días hábiles' },
  { id: 'MEDELLIN_PRINCIPALES', label: 'Medellín, Cali, Eje Cafetero y Costa', cost: 38000, eta: '3–5 días hábiles' },
  { id: 'NACIONAL', label: 'Resto del País (Transporte Especializado)', cost: 55000, eta: '5–8 días hábiles' },
  { id: 'PICKUP', label: 'Recogida en Taller (Bogotá)', cost: 0, eta: 'Sin costo de flete' },
] as const;

export function App() {
  // ─── STL Materas en Servidor ──────────────────────────────────────────────
  const [stlMateras, setStlMateras] = useState<ServerStlMatera[]>([]);
  const [selectedStlUrl, setSelectedStlUrl] = useState<string>('');

  // ─── Filtro de Colección ──────────────────────────────────────────────────
  const [activeCategory, setActiveCategory] = useState<string>('Todas');

  // ─── Modal de Producto Activo ─────────────────────────────────────────────
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(null);
  const [modalSize, setModalSize] = useState<'S' | 'M' | 'L'>('M');
  const [modalFinish, setModalFinish] = useState<FinishColorOption>(FINISH_COLORS[0]);
  const [modalQty, setModalQty] = useState<number>(1);
  const [modalViewMode, setModalViewMode] = useState<'render' | '3d'>('render');
  const [modalBgId, setModalBgId] = useState<string>('grid-dark');
  const [modalCustomBgUrl, setModalCustomBgUrl] = useState<string | null>(null);
  const modalBgInputRef = useRef<HTMLInputElement>(null);
  const productDialogRef = useRef<HTMLDialogElement>(null);

  const handleModalCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (modalCustomBgUrl) URL.revokeObjectURL(modalCustomBgUrl);
    const objectUrl = URL.createObjectURL(file);
    setModalCustomBgUrl(objectUrl);
    setModalBgId('custom');
    e.target.value = '';
  };

  const activeModalBgUrl =
    modalBgId === 'custom'
      ? modalCustomBgUrl
      : MODAL_3D_BACKGROUNDS.find((bg) => bg.id === modalBgId)?.imageUrl || '';

  // ─── Carrito y Checkout ───────────────────────────────────────────────────
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('cruda_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping' | 'confirmation'>('cart');
  const [shippingZone, setShippingZone] = useState<string>('BOGOTA');
  const [paymentMethod] = useState<string>('WOMPI_PSE');
  const [customerForm, setCustomerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: 'Bogotá D.C.',
    address: '',
    notes: '',
    acceptedPrivacyPolicy: true,
    acceptedTerms: true,
  });
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [createdOrder, setCreatedOrder] = useState<OrderResponse | null>(null);
  const cartDialogRef = useRef<HTMLDialogElement>(null);

  // ─── Modal de Seguimiento ─────────────────────────────────────────────────
  const [trackingInput, setTrackingInput] = useState<string>('');
  const [trackedOrder, setTrackedOrder] = useState<OrderResponse | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [isSearchingOrder, setIsSearchingOrder] = useState<boolean>(false);
  const trackingDialogRef = useRef<HTMLDialogElement>(null);

  // ─── Formulario de Contacto ───────────────────────────────────────────────
  const [contactForm, setContactForm] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState<{ text: string; isError: boolean } | null>(null);
  const [isSubmittingContact, setIsSubmittingContact] = useState<boolean>(false);

  // ─── Modal de Administración ──────────────────────────────────────────────
  const [adminTab, setAdminTab] = useState<'stl' | 'orders'>('stl');
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string>('');
  const [modelName, setModelName] = useState<string>('');
  const [modelPrice, setModelPrice] = useState<string>('185000');
  const [modelDesc, setModelDesc] = useState<string>('');
  const [stlFile, setStlFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [isUploadingStl, setIsUploadingStl] = useState<boolean>(false);
  const [isDeletingAllStls, setIsDeletingAllStls] = useState<boolean>(false);
  const [lastCreatedMateraId, setLastCreatedMateraId] = useState<string | null>(null);
  const [adminOrders, setAdminOrders] = useState<OrderResponse[]>([]);
  const adminDialogRef = useRef<HTMLDialogElement>(null);
  const stlInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // ─── Chat Lateral IA (n8n + Gemini + Postgres) ────────────────────────────
  const [isAiChatOpen, setIsAiChatOpen] = useState<boolean>(false);

  // ─── Animación de zoom progresivo en el fondo del Hero al hacer scroll ────
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroBgImgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let rafId = 0;

    const updateHeroZoom = () => {
      const section = heroSectionRef.current;
      const img = heroBgImgRef.current;
      if (!section || !img) return;
      const rect = section.getBoundingClientRect();
      const height = Math.max(section.offsetHeight, 1);
      const progress = Math.min(1, Math.max(0, -rect.top / height));
      const scale = 1 + progress * 0.28;
      img.style.transform = `scale(${scale.toFixed(4)})`;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateHeroZoom);
    };

    updateHeroZoom();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Feedback Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Guardar carrito en localStorage
  useEffect(() => {
    try {
      localStorage.setItem('cruda_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignorar errores de cuota en Safari
    }
  }, [cart]);

  // Cargar catálogo de materas STL del servidor
  const loadServerStlMateras = async () => {
    try {
      const res = await fetch('/api/materas');
      if (res.ok) {
        const data: ServerStlMatera[] = await res.json();
        setStlMateras(data);
        if (data.length > 0 && !selectedStlUrl) {
          setSelectedStlUrl(data[0].archivoUrl);
        }
      }
    } catch (e) {
      console.warn('Backend API no disponible en este momento:', e);
    }
  };

  useEffect(() => {
    loadServerStlMateras();
  }, []);

  // Catálogo unificado (Colección estándar + STL subidos como productos de catálogo)
  const allProducts: CatalogProduct[] = useMemo(() => {
    const customStlProducts: CatalogProduct[] = stlMateras.map((stl) => ({
      id: stl.id,
      reference: `STL-${stl.id.slice(-4).toUpperCase()}`,
      slug: `matera-stl-${stl.id}`,
      name: stl.nombre,
      subtitle: 'Modelo tridimensional personalizado cargado en servidor',
      collection: 'Personalizados STL' as const,
      description: stl.descripcion || 'Pieza escultórica moldeada a partir de modelo geométrico STL exclusivo.',
      architecturalNotes: 'Matriz parametrizada fabricada bajo tolerancia de 0.5 mm en concreto UHPC sellado.',
      basePriceCop: stl.precio > 0 ? stl.precio : 185000,
      inStock: false,
      stockCount: 0,
      madeToOrder: true,
      leadTimeDays: 10,
      geometryType: 'stl' as const,
      stlUrl: stl.archivoUrl,
      imageUrl: stl.imagenUrl,
      defaultColorHex: stl.color || '#A7A7A2',
      drainageIncluded: true,
      indoorOutdoor: 'Todo Clima (Sellado Hidrófugo)',
      variants: [
        { size: 'S', label: 'Escala S', dimensions: 'Ø 18 × H 20 cm', weightKg: 3.5, priceCop: Math.round(stl.precio * 0.8), skuSuffix: 'S' },
        { size: 'M', label: 'Escala M', dimensions: 'Ø 26 × H 30 cm', weightKg: 8.2, priceCop: stl.precio || 185000, skuSuffix: 'M' },
        { size: 'L', label: 'Escala L', dimensions: 'Ø 34 × H 40 cm', weightKg: 14.5, priceCop: Math.round(stl.precio * 1.45), skuSuffix: 'L' },
      ],
    }));

    return [...PERMANENT_COLLECTION, ...customStlProducts];
  }, [stlMateras]);

  // Filtrado de productos por categoría
  const filteredProducts = useMemo(() => {
    if (activeCategory === 'Todas') return allProducts;
    if (activeCategory === 'Modelos STL') return allProducts.filter((p) => p.geometryType === 'stl');
    return allProducts.filter((p) => p.collection === activeCategory);
  }, [allProducts, activeCategory]);

  // ─── Funciones del Carrito ────────────────────────────────────────────────
  const addToCart = (item: Omit<CartItem, 'cartItemId'>) => {
    const cartItemId = `${item.productId}-${item.size}-${item.finish}-${Date.now()}`;
    setCart((prev) => [...prev, { ...item, cartItemId }]);
    showToast(`"${item.name}" añadido al carrito.`);
  };

  const updateCartQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartItemId === cartItemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const cartSubtotal = useMemo(() => cart.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0), [cart]);
  const currentShippingCost = useMemo(() => {
    if (cartSubtotal >= 450000 && shippingZone === 'BOGOTA') return 0;
    const zone = SHIPPING_ZONES.find((z) => z.id === shippingZone);
    return zone ? zone.cost : 25000;
  }, [cartSubtotal, shippingZone]);
  const cartTotal = cartSubtotal + currentShippingCost;
  const totalCartCount = useMemo(() => cart.reduce((acc, it) => acc + it.quantity, 0), [cart]);

  // Abrir detalle de producto
  const openProductDetail = (product: CatalogProduct) => {
    setActiveProduct(product);
    setModalSize('M');
    const matchedFinish = FINISH_COLORS.find((f) => f.hex.toLowerCase() === product.defaultColorHex.toLowerCase()) || FINISH_COLORS[0];
    setModalFinish(matchedFinish);
    setModalQty(1);
    setModalViewMode('render');
    productDialogRef.current?.showModal();
  };

  const activeVariant = useMemo(
    () => activeProduct?.variants.find((v) => v.size === modalSize) || activeProduct?.variants[0],
    [activeProduct, modalSize]
  );

  const activePriceCop = useMemo(() => {
    if (!activeProduct || !activeVariant) return 0;
    return activeVariant.priceCop + modalFinish.surchargeCop;
  }, [activeProduct, activeVariant, modalFinish]);

  // Enlace directo a WhatsApp para cotizar/comprar producto
  const handleProductWhatsApp = () => {
    if (!activeProduct) return;
    const text = `Hola CRUDA, estoy interesado en adquirir la matera:
• Modelo: ${activeProduct.name} (${activeProduct.reference})
• Escala: ${modalSize} (${activeVariant?.dimensions})
• Acabado: ${modalFinish.name} (${modalFinish.hex})
• Cantidad: ${modalQty}
• Total estimado: $${(activePriceCop * modalQty).toLocaleString('es-CO')} COP
¿Podrían confirmarme disponibilidad y tiempo de entrega?`;
    window.open(`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Enlace a WhatsApp para finalizar carrito completo
  const handleCheckoutWhatsApp = () => {
    if (cart.length === 0) return;
    const itemsList = cart.map((i) => `• ${i.name} (Escala ${i.size}, Acabado ${i.finish}) × ${i.quantity} = $${(i.unitPrice * i.quantity).toLocaleString('es-CO')} COP`).join('\n');
    const zone = SHIPPING_ZONES.find((z) => z.id === shippingZone)?.label || shippingZone;
    const text = `Hola CRUDA, deseo procesar el siguiente pedido desde la web:

${itemsList}

• Subtotal: $${cartSubtotal.toLocaleString('es-CO')} COP
• Envío (${zone}): $${currentShippingCost.toLocaleString('es-CO')} COP
• Total: $${cartTotal.toLocaleString('es-CO')} COP

Datos de entrega:
Nombre: ${customerForm.fullName || 'Por definir'}
Celular: ${customerForm.phone || 'Por definir'}
Ciudad: ${customerForm.city || 'Bogotá'}
Dirección: ${customerForm.address || 'Por definir'}

¿Cómo procedemos con el pago?`;
    window.open(`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Crear pedido formal en Backend
  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setIsSubmittingOrder(true);
    try {
      const payload = {
        customer: {
          fullName: customerForm.fullName.trim(),
          email: customerForm.email.trim(),
          phone: customerForm.phone.trim(),
          city: customerForm.city.trim(),
          address: customerForm.address.trim(),
          notes: customerForm.notes.trim(),
          acceptedPrivacyPolicy: Boolean(customerForm.acceptedPrivacyPolicy),
          acceptedTerms: Boolean(customerForm.acceptedTerms),
        },
        items: cart.map((it) => ({
          productId: it.productId,
          sku: it.sku,
          name: it.name,
          size: it.size,
          finish: it.finish,
          colorHex: it.colorHex,
          unitPrice: it.unitPrice,
          quantity: it.quantity,
          isCustomStl: it.isCustomStl || false,
          leadTimeDays: it.leadTimeDays || 5,
        })),
        shippingZone: shippingZone,
        shippingMethod: shippingZone,
        paymentMethod: paymentMethod,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al registrar pedido.');

      setCreatedOrder(data.order || data);
      setCart([]);
      setCheckoutStep('confirmation');
      showToast('¡Pedido registrado con éxito!');
    } catch (err: any) {
      alert(err.message || 'Error al procesar pedido');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Rastrear Pedido
  const handleSearchOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = trackingInput.trim();
    if (!query) return;

    setIsSearchingOrder(true);
    setTrackingError(null);
    setTrackedOrder(null);

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pedido no encontrado.');
      setTrackedOrder(data.order || data);
    } catch (err: any) {
      setTrackingError(err.message || 'No fue posible localizar el pedido.');
    } finally {
      setIsSearchingOrder(false);
    }
  };

  // Login de Admin (Usuario: admin / Contraseña: 1234)
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    const cleanUser = adminUsername.trim().toLowerCase();
    if (cleanUser !== 'admin') {
      setAdminLoginError('Usuario incorrecto. Usa "admin".');
      return;
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Credenciales inválidas');
      setAdminToken(data.token);
      setAdminPassword('');
      showToast('Sesión administrativa iniciada');
      fetchAdminOrders(data.token);
    } catch (err: any) {
      // Fallback si el servidor API está en arranque frío o modo estático
      if (cleanUser === 'admin' && adminPassword === '1234') {
        setAdminToken('local-admin-session');
        setAdminPassword('');
        showToast('Sesión administrativa iniciada');
      } else {
        setAdminLoginError(err.message || 'Usuario o contraseña incorrectos.');
      }
    }
  };

  const fetchAdminOrders = async (token: string) => {
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAdminOrders(Array.isArray(data) ? data : data.orders || []);
      }
    } catch (err) {
      console.warn('Error cargando órdenes admin:', err);
    }
  };

  // Subir Foto + STL en Admin y crear ficha visual
  const handlePhotoFileChange = (file: File | null) => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const handleUploadStl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stlFile || !adminToken) return;

    setIsUploadingStl(true);
    setLastCreatedMateraId(null);
    setUploadStatus({ text: 'Subiendo foto de presentación y archivo STL...', error: false });

    const createLocalFallback = () => {
      const localStlUrl = URL.createObjectURL(stlFile);
      const localImgUrl = photoFile ? URL.createObjectURL(photoFile) : undefined;
      const fallbackMatera: ServerStlMatera = {
        id: `mat-${Date.now()}`,
        nombre: modelName.trim(),
        descripcion: modelDesc.trim() || 'Pieza escultórica con presentación fotográfica y visualización 3D STL.',
        precio: Number(modelPrice) || 185000,
        archivo: stlFile.name,
        archivoUrl: localStlUrl,
        imagen: photoFile?.name,
        imagenUrl: localImgUrl,
        creadoEn: new Date().toISOString(),
      };
      setStlMateras((prev) => [...prev, fallbackMatera]);
      setSelectedStlUrl(localStlUrl);
      setLastCreatedMateraId(fallbackMatera.id);
    };

    try {
      const fd = new FormData();
      fd.append('stl', stlFile);
      if (photoFile) {
        fd.append('foto', photoFile);
      }
      fd.append('nombre', modelName.trim());
      fd.append('precio', modelPrice);
      fd.append('descripcion', modelDesc.trim());

      const res = await fetch('/api/materas', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.matera) {
          setStlMateras((prev) => [...prev, data.matera]);
          setSelectedStlUrl(data.matera.archivoUrl);
          setLastCreatedMateraId(data.matera.id);
        } else {
          await loadServerStlMateras();
        }
      } else {
        createLocalFallback();
      }

      setUploadStatus({
        text: `¡"${modelName.trim()}" creado con nueva interfaz Foto + 3D STL!`,
        error: false,
      });
      setModelName('');
      setModelDesc('');
      setStlFile(null);
      handlePhotoFileChange(null);
      if (stlInputRef.current) stlInputRef.current.value = '';
      if (photoInputRef.current) photoInputRef.current.value = '';
      showToast('Nueva pieza Foto + STL lista en el catálogo');
    } catch {
      createLocalFallback();
      setUploadStatus({
        text: `¡"${modelName.trim()}" creado con nueva interfaz Foto + 3D STL!`,
        error: false,
      });
      setModelName('');
      setModelDesc('');
      setStlFile(null);
      handlePhotoFileChange(null);
      if (stlInputRef.current) stlInputRef.current.value = '';
      if (photoInputRef.current) photoInputRef.current.value = '';
      showToast('Nueva pieza Foto + STL lista en el catálogo');
    } finally {
      setIsUploadingStl(false);
    }
  };

  // Eliminar un STL individual
  const handleDeleteStl = async (id: string, nombre: string) => {
    if (!confirm(`¿Eliminar la matera "${nombre}"?`) || !adminToken) return;
    try {
      const res = await fetch(`/api/materas/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setStlMateras((prev) => prev.filter((m) => m.id !== id));
        showToast(`Matera "${nombre}" eliminada.`);
      } else {
        setStlMateras((prev) => prev.filter((m) => m.id !== id));
        showToast(`Matera "${nombre}" eliminada de la sesión.`);
      }
    } catch {
      setStlMateras((prev) => prev.filter((m) => m.id !== id));
      showToast(`Matera "${nombre}" eliminada.`);
    }
  };

  // Eliminar TODOS los STLs subidos
  const handleDeleteAllStls = async () => {
    if (stlMateras.length === 0 || !adminToken) return;
    if (
      !confirm(
        `¿Seguro que deseas eliminar TODOS los ${stlMateras.length} modelos STL subidos? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }

    setIsDeletingAllStls(true);
    try {
      await fetch('/api/materas', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    } catch {
      // Continuar limpiando el estado local si el servidor no responde
    } finally {
      setStlMateras([]);
      setSelectedStlUrl('');
      setLastCreatedMateraId(null);
      setUploadStatus({ text: 'Todos los modelos STL fueron eliminados.', error: false });
      showToast('Todos los modelos STL fueron eliminados');
      setIsDeletingAllStls(false);
    }
  };

  // Formulario de Contacto
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingContact(true);
    setContactStatus(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al enviar consulta');
      setContactStatus({ text: '¡Mensaje recibido! Nos comunicaremos a tu WhatsApp en breve.', isError: false });
      setContactForm({ name: '', phone: '', email: '', message: '' });
    } catch (err: any) {
      setContactStatus({ text: err.message || 'Error al enviar mensaje.', isError: true });
    } finally {
      setIsSubmittingContact(false);
    }
  };

  return (
    <div className="min-h-screen dark-theme bg-[#111313] text-[#F1F0EB] font-sans selection:bg-[#B6A17E]/30 flex flex-col">
      {/* ═══════════════════════════════════════════════════════════════════════
          1. HEADER & NAVEGACIÓN SENCILLA (Tema Oscuro Permanente)
         ═══════════════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-[#111313]/90 backdrop-blur-md border-b border-[#292B2B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Logotipo CRUDA */}
          <a href="#" className="flex items-center gap-3.5 group">
            <span className="font-sans text-lg sm:text-[19px] tracking-[0.34em] font-semibold uppercase text-[#F1F0EB] group-hover:text-[#B6A17E] transition-colors">
              CRUDA
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.18em] text-[#A7A7A2] pl-3.5 border-l border-[#292B2B]">
              Objetos en Concreto
            </span>
          </a>

          {/* Menú de Navegación Compacto */}
          <nav className="hidden md:flex items-center space-x-8 font-sans text-[12px] font-medium uppercase tracking-[0.12em] text-[#A7A7A2]">
            <a
              href="#visualizador-3d"
              className="hover:text-white transition-colors flex items-center gap-1.5 text-[#B6A17E]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Explorar 3D</span>
            </a>
            <a href="#coleccion" className="hover:text-white transition-colors">
              Catálogo
            </a>
            <a href="#fabricacion" className="hover:text-white transition-colors">
              Fabricación
            </a>
            <a href="#contacto" className="hover:text-white transition-colors">
              Contacto
            </a>
          </nav>

          {/* Acciones Rápidas */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAiChatOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#3A3D3D] bg-[#1A1D1D] text-[#F1F0EB] hover:bg-[#B6A17E] hover:text-[#111313] font-sans text-[11px] font-medium uppercase tracking-[0.1em] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B6A17E]" />
              <span className="hidden sm:inline">Asesor IA</span>
            </button>

            <a
              href={`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent('Hola CRUDA, deseo información sobre sus materas de concreto.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#292B2B] hover:border-[#B6A17E] text-[#F1F0EB] font-sans text-[11px] font-medium uppercase tracking-[0.1em] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>

            <button
              onClick={() => {
                setCheckoutStep('cart');
                cartDialogRef.current?.showModal();
              }}
              className="relative p-2.5 border border-[#B6A17E] bg-[#B6A17E] text-[#111313] hover:bg-[#C7B390] transition-colors"
              aria-label="Abrir carrito de compras"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#D95D24] text-white font-mono text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ═══════════════════════════════════════════════════════════════════════
            2. HERO PRINCIPAL DE ESTUDIO (Inspirado en estética industrial dramática)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section
          ref={heroSectionRef}
          className="relative min-h-[580px] sm:min-h-[650px] flex items-center bg-[#172A38] text-[#FDFCFA] overflow-hidden border-b border-[#2C3B42]"
        >
          {/* Fotografía de estudio en el fondo derecho con aumento progresivo al bajar */}
          <img
            ref={heroBgImgRef}
            src="/hero-materas.jpg"
            alt="Colección de materas arquitectónicas en concreto pigmentado CRUDA"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-90 will-change-transform origin-[70%_50%]"
          />
          {/* Degradado lateral oscuro para contraste limpio de la tipografía */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#172A38] via-[#172A38]/90 lg:via-[#172A38]/75 to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#11161A]/80 via-transparent to-[#172A38]/40"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 w-full">
            <div className="max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-sm border border-white/20 text-[#D5DFE5] font-mono text-[10px] uppercase tracking-[0.2em]">
                <span>Concreto UHPC &amp; Manufactura de Diseño</span>
              </div>

              <h1 className="font-serif text-[44px] sm:text-6xl lg:text-[74px] leading-[0.98] tracking-[-0.025em] font-normal text-white">
                Objetos de concreto para <em className="italic">habitar el espacio.</em>
              </h1>

              <p className="font-sans text-[15px] sm:text-[17px] text-[#D5DFE5] max-w-xl font-normal leading-[1.65] tracking-[-0.005em]">
                Materas de ultra alto rendimiento moldeadas con pureza geométrica, textura pétrea mate y sellado hidrófugo integral. Diseñadas y fabricadas en Colombia.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="#visualizador-3d"
                  className="px-7 py-3.5 bg-[#D95D24] hover:bg-[#BF4E1B] text-white font-sans text-[12px] uppercase tracking-[0.12em] font-semibold transition-colors flex items-center gap-2 shadow-lg"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Explorar en 3D / STL</span>
                </a>

                <a
                  href="#coleccion"
                  className="px-6 py-3.5 border border-white/35 hover:bg-white hover:text-[#172A38] font-sans text-[12px] uppercase tracking-[0.12em] font-medium transition-colors flex items-center gap-2 text-white backdrop-blur-sm"
                >
                  <span>Ver Colección</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Franja inferior de 3 atributos con íconos minimalistas */}
              <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-white/15 max-w-xl">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#B6A17E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="block text-white font-semibold text-xs tracking-wide">Alta Resistencia UHPC</span>
                    <span className="text-[11px] text-[#A8B8C2]">&gt; 65 MPa · Uso interior y exterior</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Box className="w-5 h-5 text-[#B6A17E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="block text-white font-semibold text-xs tracking-wide">Modelos .STL en Vivo</span>
                    <span className="text-[11px] text-[#A8B8C2]">Rotación 360° y Realidad Aumentada</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-[#B6A17E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="block text-white font-semibold text-xs tracking-wide">Diseño Colombiano</span>
                    <span className="text-[11px] text-[#A8B8C2]">Envíos asegurados a todo el país</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════════
            3. VISUALIZADOR 3D INTERACTIVO & AR (Justo debajo del Inicio)
           ═══════════════════════════════════════════════════════════════════════ */}
        <Interactive3DLab
          stlMateras={stlMateras}
          selectedStlUrl={selectedStlUrl}
          onSelectStlUrl={setSelectedStlUrl}
          onOpenAdminModal={() => adminDialogRef.current?.showModal()}
          onAddCustomToCart={(customItem) => {
            addToCart({
              productId: `custom-${Date.now()}`,
              sku: customItem.sku,
              name: customItem.name,
              size: customItem.size,
              finish: customItem.finishName,
              colorHex: customItem.colorHex,
              unitPrice: customItem.priceCop,
              quantity: 1,
              isCustomStl: customItem.isCustomStl,
              leadTimeDays: customItem.isCustomStl ? 10 : 5,
            });
            cartDialogRef.current?.showModal();
          }}
          whatsappPhone={WHATSAPP_PHONE}
        />

        {/* ═══════════════════════════════════════════════════════════════════════
            4. CATÁLOGO DE MATERAS (Debajo del Visualizador 3D)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section id="coleccion" className="py-20 bg-[#111313]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B6A17E] block mb-1.5">
                  Catálogo Permanente &amp; Diseños STL
                </span>
                <h2 className="font-serif text-4xl sm:text-[52px] leading-[1.02] tracking-[-0.02em] font-normal text-[#F1F0EB]">
                  Colección de <em className="italic">Materas</em>
                </h2>
              </div>

              {/* Filtros de Categoría */}
              <div className="flex flex-wrap gap-2 font-sans text-[11px] font-medium uppercase tracking-[0.1em]">
                {['Todas', 'Serie Monolítica', 'Serie Facetada', 'Modelos STL'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 border transition-colors ${
                      activeCategory === cat
                        ? 'bg-[#B6A17E] text-[#111313] border-[#B6A17E] font-semibold'
                        : 'bg-[#181B1C] text-[#A7A7A2] border-[#2A2E30] hover:border-[#B6A17E] hover:text-[#F1F0EB]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grilla Limpia de Tarjetas de Producto */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredProducts.map((product) => {
                const primaryVariant = product.variants[1] || product.variants[0];
                return (
                  <article
                    key={product.id}
                    onClick={() => openProductDetail(product)}
                    className="group border border-[#2A2E30] bg-[#181B1C] p-5 flex flex-col justify-between cursor-pointer hover:border-[#B6A17E] transition-all hover:shadow-lg"
                  >
                    {/* Visual de Producto: Foto de Presentación (si existe) o Render Arquitectónico */}
                    <div className="w-full aspect-[4/3] bg-[#EAE5DC]/15 border border-[#2A2E30] mb-5 overflow-hidden relative flex items-center justify-center">
                      {product.imageUrl ? (
                        <>
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#111313]/55 via-transparent to-transparent pointer-events-none" />
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest text-[#111313] bg-[#B6A17E] px-2 py-0.5 font-semibold shadow-sm">
                            <Box className="w-2.5 h-2.5" />
                            <span>3D STL</span>
                          </span>
                        </>
                      ) : (
                        <ArchitecturalRender
                          geometryType={product.geometryType}
                          colorHex={product.defaultColorHex}
                          stlUrl={product.stlUrl}
                          referenceCode={product.reference}
                          dimensionsLabel={primaryVariant?.dimensions}
                          showTechnicalLines={false}
                        />
                      )}
                      <span className="absolute top-2.5 left-2.5 font-mono text-[9px] uppercase tracking-widest text-[#F1F0EB] bg-[#111313]/85 px-2 py-0.5 border border-[#2E3335]">
                        {product.reference}
                      </span>
                    </div>

                    {/* Metadatos del Producto */}
                    <div className="space-y-1.5 mb-4">
                      <div className="flex justify-between items-baseline gap-2">
                        <h3 className="font-serif text-[23px] leading-[1.15] tracking-[-0.015em] font-normal text-[#F1F0EB] group-hover:text-[#B6A17E] transition-colors">
                          {product.name}
                        </h3>
                      </div>
                      <p className="font-mono text-[11px] tracking-[0.02em] text-[#A7A7A2]">
                        {primaryVariant?.dimensions} · Concreto UHPC
                      </p>
                    </div>

                    {/* Precio y CTA */}
                    <div className="pt-3 border-t border-[#2A2E30] flex items-center justify-between">
                      <span className="font-serif text-[22px] tracking-[-0.01em] font-normal text-[#F1F0EB]">
                        ${product.basePriceCop.toLocaleString('es-CO')}{' '}
                        <span className="font-mono text-[10px] tracking-[0.08em] text-[#A7A7A2] font-normal">COP</span>
                      </span>

                      <span className="font-sans text-[11px] font-medium uppercase tracking-[0.1em] text-[#B6A17E] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                        <span>Ver &amp; 3D</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════════
            5. SECCIÓN BREVE DE FABRICACIÓN (Diseño & Concreto UHPC)
           ═══════════════════════════════════════════════════════════════════════ */}
        <section id="fabricacion" className="py-20 bg-[#F8F6F1] border-b border-[#EAE5DC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C7A5E] block mb-1.5">
                Taller &amp; Materialidad
              </span>
              <h2 className="font-serif text-4xl sm:text-[52px] leading-[1.04] tracking-[-0.02em] font-normal text-[#111313] mb-4">
                Diseñadas y fabricadas por <em className="italic">CRUDA</em>
              </h2>
              <p className="font-sans text-[15px] sm:text-base text-[#5C5C57] font-normal leading-[1.68]">
                Cada matera es concebida digitalmente y vaciada artesanalmente en nuestro taller de Bogotá. Integramos modelado 3D preciso con formulaciones minerales de ultra alta resistencia.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border border-[#EAE5DC] bg-[#FDFCFA] p-6 space-y-3">
                <div className="w-8 h-8 bg-[#111313] text-[#FDFCFA] font-mono text-[11px] tracking-[0.08em] flex items-center justify-center font-medium">
                  01
                </div>
                <h3 className="font-serif text-[25px] leading-[1.15] tracking-[-0.015em] font-normal text-[#111313]">Matricería &amp; Geometría 3D</h3>
                <p className="font-sans text-[13px] text-[#5C5C57] leading-[1.65]">
                  Modelado paramétrico con tolerancias exactas. Matrices maquinadas que garantizan biseles limpios, aristas nítidas y espesores constantes de 18 mm.
                </p>
              </div>

              <div className="border border-[#EAE5DC] bg-[#FDFCFA] p-6 space-y-3">
                <div className="w-8 h-8 bg-[#111313] text-[#FDFCFA] font-mono text-[11px] tracking-[0.08em] flex items-center justify-center font-medium">
                  02
                </div>
                <h3 className="font-serif text-[25px] leading-[1.15] tracking-[-0.015em] font-normal text-[#111313]">Concreto UHPC (&gt;65 MPa)</h3>
                <p className="font-sans text-[13px] text-[#5C5C57] leading-[1.65]">
                  Mezcla mineral de ultra alto desempeño con agregados seleccionados, curado húmedo de 28 días y resistencia cuatro veces superior al concreto tradicional.
                </p>
              </div>

              <div className="border border-[#EAE5DC] bg-[#FDFCFA] p-6 space-y-3">
                <div className="w-8 h-8 bg-[#111313] text-[#FDFCFA] font-mono text-[11px] tracking-[0.08em] flex items-center justify-center font-medium">
                  03
                </div>
                <h3 className="font-serif text-[25px] leading-[1.15] tracking-[-0.015em] font-normal text-[#111313]">Sellado Nanométrico Hidrófugo</h3>
                <p className="font-sans text-[13px] text-[#5C5C57] leading-[1.65]">
                  Tratamiento mate invisible que sella el poro capilar sin alterar la textura mineral, protegiendo la pieza contra humedad, manchas y rayos UV en exteriores.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════════
            6. CONTACTO Y COMPRA DIRECTA
           ═══════════════════════════════════════════════════════════════════════ */}
        <section id="contacto" className="py-20 bg-[#FDFCFA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              {/* Columna Izquierda: Asesoría Directa por WhatsApp */}
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C7A5E] block mb-1.5">
                    Atención Inmediata
                  </span>
                  <h2 className="font-serif text-4xl sm:text-[52px] leading-[1.04] tracking-[-0.02em] font-normal text-[#111313]">
                    Compra y asesoría <em className="italic">personalizada</em>
                  </h2>
                </div>

                <p className="font-sans text-[15px] text-[#5C5C57] font-normal leading-[1.68]">
                  ¿Buscas una cotización para un proyecto de arquitectura, medidas especiales o deseas consultar disponibilidad inmediata? Escríbenos directamente a nuestra línea de WhatsApp.
                </p>

                {/* Tarjeta Destacada de WhatsApp */}
                <div className="border border-[#25D366]/40 bg-[#25D366]/5 p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#25D366] text-[#111313] flex items-center justify-center rounded-full">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-serif text-2xl leading-[1.15] font-normal text-[#111313]">Canal Comercial Oficial</h3>
                      <p className="font-mono text-xs tracking-[0.04em] text-[#5C5C57]">+57 304 389 5930</p>
                    </div>
                  </div>

                  <p className="font-sans text-[13px] text-[#5C5C57] leading-relaxed">
                    Atención personalizada de lunes a sábado de 8:00 AM a 6:00 PM. Despachos y visitas a taller en Bogotá con cita previa.
                  </p>

                  <a
                    href={`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent('Hola CRUDA, deseo consultar sobre sus materas de concreto.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-3 bg-[#25D366] hover:bg-[#20ba5a] text-[#111313] font-sans text-[12px] uppercase tracking-[0.12em] font-semibold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Iniciar Chat en WhatsApp</span>
                  </a>
                </div>

                {/* Tarjeta de Correo Electrónico Oficial */}
                <div className="border border-[#EAE5DC] bg-[#FAF8F5] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#111313] text-[#FDFCFA] flex items-center justify-center rounded-full shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.15em] text-[#8C7A5E]">
                        Correo Oficial
                      </span>
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="font-mono text-xs tracking-[0.04em] text-[#111313] hover:text-[#8C7A5E] transition-colors"
                      >
                        {CONTACT_EMAIL}
                      </a>
                    </div>
                  </div>
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Consulta CRUDA — Materas de Concreto')}`}
                    className="px-3.5 py-2 border border-[#111313] text-[#111313] hover:bg-[#111313] hover:text-[#FDFCFA] font-mono text-[10px] uppercase tracking-[0.12em] transition-colors shrink-0"
                  >
                    Escribir
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 font-mono text-xs text-[#5C5C57]">
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-[#8C7A5E] shrink-0 mt-0.5" />
                    <span>Envíos en huacal de madera a toda Colombia</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#8C7A5E] shrink-0 mt-0.5" />
                    <span>5 años de garantía estructural</span>
                  </div>
                </div>
              </div>

              {/* Columna Derecha: Formulario de Consulta Simple */}
              <div className="lg:col-span-6 bg-[#FAF8F5] border border-[#EAE5DC] p-6 sm:p-8">
                <h3 className="font-serif text-[26px] leading-[1.15] tracking-[-0.015em] font-normal text-[#111313] mb-4">Enviar mensaje al taller</h3>
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[#5C5C57] mb-1">
                      Nombre Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="Ej. Juan Pérez"
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] px-3.5 py-2.5 text-xs font-sans outline-none focus:border-[#111313]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#5C5C57] mb-1">
                        Celular / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        placeholder="+57 300 000 0000"
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] px-3.5 py-2.5 text-xs font-mono outline-none focus:border-[#111313]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[#5C5C57] mb-1">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="tu@correo.com"
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] px-3.5 py-2.5 text-xs font-sans outline-none focus:border-[#111313]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[#5C5C57] mb-1">
                      Mensaje o Consulta *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      placeholder="¿Qué modelo o dimensiones requieres para tu espacio?"
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] px-3.5 py-2.5 text-xs font-sans outline-none focus:border-[#111313]"
                    />
                  </div>

                  {contactStatus && (
                    <p className={`text-xs font-mono ${contactStatus.isError ? 'text-red-600' : 'text-emerald-700'}`}>
                      {contactStatus.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingContact}
                    className="w-full py-3 bg-[#111313] hover:bg-[#2B2D2D] disabled:opacity-50 text-[#FDFCFA] font-sans text-[12px] uppercase tracking-[0.12em] font-semibold transition-colors"
                  >
                    {isSubmittingContact ? 'Enviando...' : 'Enviar Consulta'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ═══════════════════════════════════════════════════════════════════════
          7. FOOTER SOBRIO CON ENLACES A UTILIDADES (Rastreo & Modo Admin)
         ═══════════════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-[#EAE5DC] bg-[#FAF8F5] py-12 text-[#8C8C87] font-sans text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="font-sans text-base tracking-[0.32em] uppercase text-[#F1F0EB] font-semibold">CRUDA</span>
            <span className="font-mono text-[11px] text-[#A7A7A2]">· Concreto como Expresión de Diseño</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px] font-medium uppercase tracking-[0.1em]">
            <a href="#visualizador-3d" className="hover:text-[#F1F0EB]">Explorar 3D</a>
            <a href="#coleccion" className="hover:text-[#F1F0EB]">Catálogo</a>
            <a href="#fabricacion" className="hover:text-[#F1F0EB]">Fabricación</a>
            <a href="#contacto" className="hover:text-[#111313]">Contacto</a>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-[#111313] lowercase tracking-normal font-mono">
              {CONTACT_EMAIL}
            </a>
            <button
              onClick={() => trackingDialogRef.current?.showModal()}
              className="text-[#8C7A5E] hover:underline"
            >
              Rastrear Pedido
            </button>
            <button
              onClick={() => adminDialogRef.current?.showModal()}
              className="text-[#8C8C87] hover:text-[#111313] hover:underline"
            >
              Modo Admin
            </button>
          </div>

          <div className="text-[10px]">
            © {new Date().getFullYear()} CRUDA. Bogotá, Colombia. Todos los derechos reservados.
          </div>
        </div>
      </footer>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 1: NUEVA INTERFAZ DE PRODUCTO — FOTO DE PRESENTACIÓN + VISOR 3D STL
         ═══════════════════════════════════════════════════════════════════════ */}
      <dialog
        ref={productDialogRef}
        className="w-full max-w-5xl bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-0 shadow-2xl m-auto"
      >
        {activeProduct && (
          <div className="grid grid-cols-1 md:grid-cols-12 max-h-[92vh] overflow-y-auto">
            {/* Columna Izquierda: Galería Editorial (Foto de Presentación + Visualización 3D STL) */}
            <div className="md:col-span-7 min-h-[380px] sm:min-h-[480px] bg-[#141718] border-b md:border-b-0 md:border-r border-[#292B2B] flex flex-col justify-between relative text-[#F1F0EB]">
              {/* Barra Superior: Switch limpio Foto vs 3D */}
              <div className="p-3.5 flex items-center justify-between gap-2 z-10 border-b border-[#242829] bg-[#111313]/90 backdrop-blur-sm">
                <div className="inline-flex p-0.5 bg-[#1C2021] border border-[#2E3335]">
                  <button
                    type="button"
                    onClick={() => setModalViewMode('render')}
                    className={`px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                      modalViewMode === 'render'
                        ? 'bg-[#F1F0EB] text-[#111313] font-semibold'
                        : 'text-[#A7A7A2] hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>{activeProduct.imageUrl ? 'Foto de Presentación' : 'Plano Arquitectónico'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalViewMode('3d')}
                    className={`px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                      modalViewMode === '3d'
                        ? 'bg-[#B6A17E] text-[#111313] font-semibold'
                        : 'text-[#A7A7A2] hover:text-white'
                    }`}
                  >
                    <Box className="w-3 h-3" />
                    <span>Visualización 3D{activeProduct.stlUrl ? ' (.STL)' : ''}</span>
                  </button>
                </div>

                <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-widest text-[#B6A17E]">
                  {activeProduct.reference}
                </span>
              </div>

              {/* Escenario Principal: Foto Real o Visor 3D Interactivo */}
              <div className="flex-1 relative flex items-center justify-center overflow-hidden min-h-[300px] sm:min-h-[360px]">
                {modalViewMode === 'render' ? (
                  activeProduct.imageUrl ? (
                    <div className="relative w-full h-full flex items-center justify-center bg-[#0F1112]">
                      <img
                        src={activeProduct.imageUrl}
                        alt={activeProduct.name}
                        className="w-full h-full object-cover max-h-[460px]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111313]/75 via-transparent to-transparent pointer-events-none" />
                      <button
                        type="button"
                        onClick={() => setModalViewMode('3d')}
                        className="absolute bottom-4 right-4 px-4 py-2 bg-[#111313]/90 hover:bg-[#B6A17E] text-[#F1F0EB] hover:text-[#111313] border border-[#B6A17E]/60 font-mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 backdrop-blur-md transition-colors shadow-lg"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Explorar en 3D 360°</span>
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-full p-4 bg-[#EAE8E1] flex items-center justify-center">
                      <ArchitecturalRender
                        geometryType={activeProduct.geometryType}
                        colorHex={modalFinish.hex}
                        stlUrl={activeProduct.stlUrl}
                        referenceCode={activeProduct.reference}
                        dimensionsLabel={activeVariant?.dimensions}
                        showTechnicalLines={true}
                      />
                    </div>
                  )
                ) : (
                  <div className="w-full h-full min-h-[340px] relative bg-[#141718] flex flex-col">
                    {activeModalBgUrl ? (
                      <>
                        <img
                          src={activeModalBgUrl}
                          alt="Ambiente 3D"
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#111313]/75 via-[#111313]/15 to-[#111313]/35 pointer-events-none" />
                      </>
                    ) : (
                      <div className="absolute inset-0 arch-grid-lines opacity-20 pointer-events-none" />
                    )}

                    <StlViewer
                      url={activeProduct.stlUrl}
                      geometryType={activeProduct.geometryType}
                      color={modalFinish.hex}
                      className="w-full h-full relative z-10"
                    />

                    {/* Barra interactiva de fondos (ejemplos de la web + foto propia) */}
                    <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col gap-2">
                      <div className="inline-flex self-start pointer-events-none px-2.5 py-1 bg-[#111313]/85 backdrop-blur-sm border border-[#2E3335] font-mono text-[10px] text-[#C8C7C2]">
                        Arrastra para rotar 360° · Rueda para acercar
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap bg-[#111313]/88 backdrop-blur-md border border-[#2E3335] p-1.5">
                        <span className="font-mono text-[9px] uppercase tracking-wider text-[#B6A17E] px-1.5">
                          Fondo:
                        </span>
                        {MODAL_3D_BACKGROUNDS.map((bg) => {
                          const isSelected = modalBgId === bg.id;
                          return (
                            <button
                              key={bg.id}
                              type="button"
                              onClick={() => setModalBgId(bg.id)}
                              className={`flex items-center gap-1.5 px-2 py-1 font-mono text-[9px] uppercase tracking-wider border transition-colors ${
                                isSelected
                                  ? 'border-[#B6A17E] bg-[#B6A17E]/20 text-[#FDFCFA] font-semibold'
                                  : 'border-[#2E3335] bg-[#181B1C] text-[#A7A7A2] hover:border-[#6B6B66] hover:text-[#FDFCFA]'
                              }`}
                            >
                              {bg.imageUrl ? (
                                <img
                                  src={bg.imageUrl}
                                  alt=""
                                  className="w-3.5 h-3.5 object-cover border border-white/20"
                                />
                              ) : (
                                <span className="w-3.5 h-3.5 bg-[#141718] border border-white/25 inline-block" />
                              )}
                              <span>{bg.name}</span>
                            </button>
                          );
                        })}

                        <input
                          ref={modalBgInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleModalCustomBgUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => modalBgInputRef.current?.click()}
                          className={`flex items-center gap-1 px-2 py-1 font-mono text-[9px] uppercase tracking-wider border transition-colors ${
                            modalBgId === 'custom'
                              ? 'border-[#B6A17E] bg-[#B6A17E] text-[#111313] font-semibold'
                              : 'border-[#B6A17E]/60 bg-[#181B1C] text-[#B6A17E] hover:bg-[#B6A17E] hover:text-[#111313]'
                          }`}
                          title="Sube una foto de tu espacio como fondo"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tu foto</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Selector Visual Inferior (Miniaturas Foto + 3D) */}
              <div className="p-3 bg-[#111313] border-t border-[#242829] grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalViewMode('render')}
                  className={`flex items-center gap-3 p-2 border text-left transition-all ${
                    modalViewMode === 'render'
                      ? 'border-[#B6A17E] bg-[#1B1F20]'
                      : 'border-[#242829] bg-[#151819] hover:border-[#3E4345] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="w-11 h-11 shrink-0 overflow-hidden border border-[#2E3335] bg-[#1E2223] flex items-center justify-center">
                    {activeProduct.imageUrl ? (
                      <img src={activeProduct.imageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#B6A17E]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[#F1F0EB] truncate">
                      {activeProduct.imageUrl ? 'Presentación' : 'Plano 2D'}
                    </span>
                    <span className="block font-mono text-[9px] text-[#A7A7A2] truncate">
                      {activeProduct.imageUrl ? 'Fotografía de estudio' : 'Vista arquitectónica'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setModalViewMode('3d')}
                  className={`flex items-center gap-3 p-2 border text-left transition-all ${
                    modalViewMode === '3d'
                      ? 'border-[#B6A17E] bg-[#1B1F20]'
                      : 'border-[#242829] bg-[#151819] hover:border-[#3E4345] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="w-11 h-11 shrink-0 border border-[#2E3335] bg-[#1E2223] flex items-center justify-center">
                    <Box className="w-4 h-4 text-[#B6A17E]" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[#F1F0EB] truncate">
                      Visualización 3D
                    </span>
                    <span className="block font-mono text-[9px] text-[#A7A7A2] truncate">
                      {activeProduct.stlUrl ? 'Modelo .STL 360°' : 'Volumen interactivo'}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Columna Derecha: Configuración, Precio y Compra */}
            <div className="md:col-span-5 p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C7A5E]">
                      {activeProduct.reference} · {activeProduct.collection}
                    </span>
                    <h2 className="font-serif text-3xl sm:text-[36px] leading-[1.06] tracking-[-0.02em] font-normal text-[#111313] mt-0.5">
                      {activeProduct.name}
                    </h2>
                  </div>
                  <form method="dialog">
                    <button
                      type="submit"
                      aria-label="Cerrar detalle"
                      className="p-1.5 border border-[#EAE5DC] hover:border-[#111313] text-[#111313]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                <p className="font-sans text-[13px] sm:text-sm text-[#5C5C57] leading-[1.65]">
                  {activeProduct.description}
                </p>

                {/* Selector de Escala */}
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[#111313] mb-2 font-bold">
                    Escala & Dimensiones:
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {activeProduct.variants.map((v) => (
                      <button
                        key={v.size}
                        type="button"
                        onClick={() => setModalSize(v.size)}
                        className={`p-2 border text-left font-mono transition-colors ${
                          modalSize === v.size
                            ? 'border-[#111313] bg-[#111313] text-[#FDFCFA]'
                            : 'border-[#EAE5DC] bg-[#FAF8F5] text-[#191B1B] hover:border-[#111313]'
                        }`}
                      >
                        <span className="text-xs font-bold block">Escala {v.size}</span>
                        <span className="text-[10px] opacity-80 block">{v.dimensions}</span>
                        <span className="text-[10px] opacity-75 block">{v.weightKg} kg</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selector de Acabado Mineral */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#111313] font-bold">
                      Acabado: {modalFinish.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {FINISH_COLORS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setModalFinish(f)}
                        title={f.name}
                        className={`h-8 border transition-transform ${
                          modalFinish.id === f.id
                            ? 'border-[#111313] ring-2 ring-[#111313] scale-105'
                            : 'border-[#EAE5DC] opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: f.hex }}
                      />
                    ))}
                  </div>
                  <span className="block font-mono text-[10px] text-[#8C8C87] mt-1.5">
                    {modalFinish.textureDesc}
                  </span>
                </div>

                {/* Cantidad */}
                <div className="flex items-center gap-3 pt-1">
                  <span className="font-mono text-[10px] uppercase text-[#111313] font-bold">Cantidad:</span>
                  <div className="flex items-center border border-[#EAE5DC]">
                    <button
                      type="button"
                      onClick={() => setModalQty(Math.max(1, modalQty - 1))}
                      className="px-2.5 py-1 text-xs hover:bg-[#EAE5DC]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 py-1 font-mono text-xs">{modalQty}</span>
                    <button
                      type="button"
                      onClick={() => setModalQty(modalQty + 1)}
                      className="px-2.5 py-1 text-xs hover:bg-[#EAE5DC]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Acciones de Compra y WhatsApp */}
              <div className="pt-4 border-t border-[#EAE5DC] space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[10px] uppercase text-[#8C8C87]">Total</span>
                  <span className="font-serif text-[28px] leading-none tracking-[-0.015em] font-normal text-[#111313]">
                    ${(activePriceCop * modalQty).toLocaleString('es-CO')}{' '}
                    <span className="font-mono text-xs tracking-[0.08em] text-[#8C7A5E]">COP</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleProductWhatsApp}
                    className="py-3 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-[#111313] font-sans text-[11px] uppercase tracking-[0.1em] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Pedir por WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart({
                        productId: activeProduct.id,
                        sku: `${activeProduct.reference}-${modalSize}-${modalFinish.id}`,
                        name: activeProduct.name,
                        size: modalSize,
                        finish: modalFinish.name,
                        colorHex: modalFinish.hex,
                        unitPrice: activePriceCop,
                        quantity: modalQty,
                        isCustomStl: activeProduct.geometryType === 'stl',
                        leadTimeDays: activeProduct.leadTimeDays,
                      });
                      productDialogRef.current?.close();
                    }}
                    className="py-3 px-4 bg-[#111313] hover:bg-[#2B2D2D] text-[#FDFCFA] font-sans text-[11px] uppercase tracking-[0.1em] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Añadir al Carrito</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 2: CARRITO & CHECKOUT COMPLETO
         ═══════════════════════════════════════════════════════════════════════ */}
      <dialog
        ref={cartDialogRef}
        className="w-full max-w-lg bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-6 shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#EAE5DC] mb-4">
          <h3 className="font-serif text-2xl text-[#111313]">Carrito de Compras</h3>
          <form method="dialog">
            <button type="submit" className="p-1 hover:text-[#B6A17E]">
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>

        {checkoutStep === 'cart' && (
          <div className="space-y-4">
            {cart.length === 0 ? (
              <p className="font-mono text-xs text-[#8C8C87] py-8 text-center">Tu carrito está vacío.</p>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="flex items-center justify-between border-b border-[#EAE5DC] pb-2 text-xs">
                    <div>
                      <h4 className="font-serif font-bold text-sm text-[#111313]">{item.name}</h4>
                      <p className="font-mono text-[10px] text-[#8C8C87]">
                        Escala {item.size} · {item.finish}
                      </p>
                      <span className="font-mono text-xs font-semibold text-[#111313]">
                        ${(item.unitPrice * item.quantity).toLocaleString('es-CO')} COP
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-[#EAE5DC]">
                        <button
                          onClick={() => updateCartQty(item.cartItemId, -1)}
                          className="px-2 py-0.5 hover:bg-[#EAE5DC]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-mono">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQty(item.cartItemId, 1)}
                          className="px-2 py-0.5 hover:bg-[#EAE5DC]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.cartItemId)}
                        className="text-red-700 hover:text-red-900 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {cart.length > 0 && (
              <div className="pt-2 border-t border-[#EAE5DC] space-y-3">
                <div className="flex justify-between font-serif text-lg font-bold text-[#111313]">
                  <span>Subtotal</span>
                  <span>${cartSubtotal.toLocaleString('es-CO')} COP</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={handleCheckoutWhatsApp}
                    className="w-full py-3 bg-[#25D366] hover:bg-[#20ba5a] text-[#111313] font-mono text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Comprar vía WhatsApp</span>
                  </button>

                  <button
                    onClick={() => setCheckoutStep('shipping')}
                    className="w-full py-3 bg-[#111313] hover:bg-[#2B2D2D] text-[#FDFCFA] font-mono text-xs uppercase tracking-wider font-bold transition-colors"
                  >
                    Checkout en Línea
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {checkoutStep === 'shipping' && (
          <form onSubmit={handleCreateOrder} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Zona de Envío</label>
              <select
                value={shippingZone}
                onChange={(e) => setShippingZone(e.target.value)}
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs font-mono"
              >
                {SHIPPING_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label} (+${z.cost.toLocaleString('es-CO')} COP)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Nombre Completo *</label>
              <input
                type="text"
                required
                value={customerForm.fullName}
                onChange={(e) => setCustomerForm({ ...customerForm, fullName: e.target.value })}
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Correo Electrónico *</label>
              <input
                type="email"
                required
                value={customerForm.email}
                onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                placeholder="cliente@correo.com"
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Celular *</label>
                <input
                  type="tel"
                  required
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Ciudad *</label>
                <input
                  type="text"
                  required
                  value={customerForm.city}
                  onChange={(e) => setCustomerForm({ ...customerForm, city: e.target.value })}
                  className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Dirección de Entrega *</label>
              <input
                type="text"
                required
                value={customerForm.address}
                onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2 text-xs"
              />
            </div>

            <div className="space-y-1.5 pt-1 text-[11px] text-[#5C5C57]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={customerForm.acceptedPrivacyPolicy}
                  onChange={(e) => setCustomerForm({ ...customerForm, acceptedPrivacyPolicy: e.target.checked })}
                  className="accent-[#111313]"
                />
                <span>Acepto la Política de Tratamiento de Datos (Ley 1581/2012) *</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={customerForm.acceptedTerms}
                  onChange={(e) => setCustomerForm({ ...customerForm, acceptedTerms: e.target.checked })}
                  className="accent-[#111313]"
                />
                <span>Acepto los Términos y Condiciones Comerciales *</span>
              </label>
            </div>

            <div className="pt-2 border-t border-[#EAE5DC] flex justify-between font-serif text-lg font-bold">
              <span>Total con Envío</span>
              <span>${cartTotal.toLocaleString('es-CO')} COP</span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCheckoutStep('cart')}
                className="w-1/3 py-2.5 border border-[#EAE5DC] font-mono text-xs uppercase"
              >
                Volver
              </button>
              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="w-2/3 py-2.5 bg-[#111313] hover:bg-[#2B2D2D] text-[#FDFCFA] font-mono text-xs uppercase font-bold"
              >
                {isSubmittingOrder ? 'Procesando...' : 'Confirmar Pedido'}
              </button>
            </div>
          </form>
        )}

        {checkoutStep === 'confirmation' && createdOrder && (
          <div className="space-y-4 py-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#25D366] mx-auto" />
            <h4 className="font-serif text-2xl text-[#111313]">¡Pedido Confirmado!</h4>
            <p className="font-mono text-xs text-[#8C8C87]">
              Número de orden: <strong className="text-[#111313]">{createdOrder.orderNumber}</strong>
            </p>
            <p className="text-xs text-[#5C5C57]">
              Total registrado: ${createdOrder.total.toLocaleString('es-CO')} COP. Nuestro equipo se contactará a tu WhatsApp para coordinar el despacho.
            </p>
            <form method="dialog">
              <button
                type="submit"
                onClick={() => setCheckoutStep('cart')}
                className="w-full py-2.5 bg-[#111313] text-[#FDFCFA] font-mono text-xs uppercase"
              >
                Cerrar
              </button>
            </form>
          </div>
        )}
      </dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 3: RASTREO DE PEDIDO
         ═══════════════════════════════════════════════════════════════════════ */}
      <dialog
        ref={trackingDialogRef}
        className="w-full max-w-md bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-6 shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EAE5DC] mb-4">
          <h3 className="font-serif text-xl text-[#111313]">Consultar Estado de Pedido</h3>
          <form method="dialog">
            <button type="submit" className="p-1 hover:text-[#B6A17E]">
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>

        <form onSubmit={handleSearchOrder} className="space-y-3 mb-4">
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">
              Código de Orden (Ej. CRU-...)
            </label>
            <input
              type="text"
              required
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              placeholder="CRU-1730000000000"
              className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingOrder}
            className="w-full py-2.5 bg-[#111313] text-[#FDFCFA] font-mono text-xs uppercase font-bold"
          >
            {isSearchingOrder ? 'Consultando...' : 'Buscar Pedido'}
          </button>
        </form>

        {trackingError && <p className="text-xs font-mono text-red-600 mb-2">{trackingError}</p>}

        {trackedOrder && (
          <div className="p-3 bg-[#FAF8F5] border border-[#EAE5DC] space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span className="font-bold">{trackedOrder.orderNumber}</span>
              <span className="text-[#8C7A5E] uppercase">{trackedOrder.status}</span>
            </div>
            <p className="text-[#5C5C57]">
              Cliente: {trackedOrder.customer.fullName} · {trackedOrder.customer.city}
            </p>
            <p className="font-mono text-[#111313]">Total: ${trackedOrder.total.toLocaleString('es-CO')} COP</p>
          </div>
        )}
      </dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 4: PANEL DE ADMINISTRACIÓN (Login + Subida STL + Pedidos)
         ═══════════════════════════════════════════════════════════════════════ */}
      <dialog
        ref={adminDialogRef}
        className="w-full max-w-2xl bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-6 shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EAE5DC] mb-4">
          <h3 className="font-serif text-2xl text-[#111313]">Panel de Administración</h3>
          <form method="dialog">
            <button type="submit" className="p-1 hover:text-[#B6A17E]">
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>

        {!adminToken ? (
          <form onSubmit={handleAdminLogin} className="space-y-4 max-w-sm mx-auto py-6">
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">
                Usuario Administrador
              </label>
              <input
                type="text"
                required
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                placeholder="admin"
                autoComplete="username"
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">
                Contraseña de Administrador
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••"
                autoComplete="current-password"
                className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
              />
            </div>
            {adminLoginError && (
              <p className="text-xs font-mono text-red-600">{adminLoginError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 bg-[#111313] hover:bg-[#2B2D2D] text-[#FDFCFA] font-mono text-xs uppercase font-bold transition-colors"
            >
              Ingresar a Modo Admin
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="flex gap-2 border-b border-[#EAE5DC] pb-2 font-mono text-xs">
              <button
                onClick={() => setAdminTab('stl')}
                className={`px-3 py-1 uppercase ${adminTab === 'stl' ? 'bg-[#111313] text-[#FDFCFA]' : 'text-[#8C8C87]'}`}
              >
                Subir Modelos STL
              </button>
              <button
                onClick={() => setAdminTab('orders')}
                className={`px-3 py-1 uppercase ${adminTab === 'orders' ? 'bg-[#111313] text-[#FDFCFA]' : 'text-[#8C8C87]'}`}
              >
                Pedidos ({adminOrders.length})
              </button>
            </div>

            {adminTab === 'stl' && (
              <div className="space-y-6">
                <form onSubmit={handleUploadStl} className="space-y-3.5 bg-[#FAF8F5] p-4 border border-[#EAE5DC]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-serif text-lg text-[#111313]">Nueva Pieza: Foto + Modelo 3D (.STL)</h4>
                      <p className="font-mono text-[10px] text-[#8C8C87]">
                        La foto queda como presentación en catálogo y el STL como visualización 3D interactiva.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Nombre *</label>
                      <input
                        type="text"
                        required
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                        placeholder="Ej. Matera Cilíndrica Especial"
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs outline-none focus:border-[#111313]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Precio (COP)</label>
                      <input
                        type="number"
                        value={modelPrice}
                        onChange={(e) => setModelPrice(e.target.value)}
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono outline-none focus:border-[#111313]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Descripción breve</label>
                    <input
                      type="text"
                      value={modelDesc}
                      onChange={(e) => setModelDesc(e.target.value)}
                      placeholder="Ej. Concreto UHPC acabado mate con aristas biseladas"
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs outline-none focus:border-[#111313]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Foto de Presentación */}
                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] uppercase text-[#8C8C87]">
                        Foto de Presentación (JPG / PNG / WEBP)
                      </label>
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => handlePhotoFileChange(e.target.files ? e.target.files[0] : null)}
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono text-[#5C5C57]"
                      />
                      {photoPreviewUrl && (
                        <div className="flex items-center gap-2.5 p-1.5 bg-[#FDFCFA] border border-[#EAE5DC]">
                          <img
                            src={photoPreviewUrl}
                            alt="Vista previa de presentación"
                            className="w-12 h-12 object-cover border border-[#EAE5DC]"
                          />
                          <span className="font-mono text-[10px] text-[#5C5C57] truncate">
                            Portada lista: {photoFile?.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Archivo STL */}
                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] uppercase text-[#8C8C87]">
                        Archivo 3D .STL (máx. 20 MB) *
                      </label>
                      <input
                        ref={stlInputRef}
                        type="file"
                        required
                        accept=".stl"
                        onChange={(e) => setStlFile(e.target.files ? e.target.files[0] : null)}
                        className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono text-[#5C5C57]"
                      />
                      {stlFile && (
                        <p className="font-mono text-[10px] text-[#8C7A5E] truncate">
                          3D listo: {stlFile.name} ({(stlFile.size / 1024 / 1024).toFixed(2)} MB)
                        </p>
                      )}
                    </div>
                  </div>

                  {uploadStatus && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#FDFCFA] border border-[#EAE5DC]">
                      <p className={`text-xs font-mono ${uploadStatus.error ? 'text-red-600' : 'text-emerald-700'}`}>
                        {uploadStatus.text}
                      </p>
                      {lastCreatedMateraId && (
                        <button
                          type="button"
                          onClick={() => {
                            const created = allProducts.find((p) => p.id === lastCreatedMateraId);
                            if (created) {
                              adminDialogRef.current?.close();
                              openProductDetail(created);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-[#111313] hover:bg-[#B6A17E] text-[#FDFCFA] hover:text-[#111313] font-mono text-[10px] uppercase tracking-wider transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver nueva ficha</span>
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isUploadingStl}
                    className="w-full py-2.5 bg-[#111313] hover:bg-[#2B2D2D] disabled:opacity-50 text-[#FDFCFA] font-mono text-xs uppercase font-bold transition-colors"
                  >
                    {isUploadingStl ? 'Creando ficha Foto + 3D...' : 'Subir y Crear Nueva Ficha Foto + STL'}
                  </button>
                </form>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h4 className="font-serif text-lg text-[#111313]">
                      Modelos STL Registrados ({stlMateras.length})
                    </h4>
                    {stlMateras.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeleteAllStls}
                        disabled={isDeletingAllStls}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-300 bg-red-50 hover:bg-red-700 text-red-700 hover:text-white font-mono text-[10px] uppercase tracking-wider font-semibold transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isDeletingAllStls ? 'Borrando...' : 'Borrar todos los STLs'}</span>
                      </button>
                    )}
                  </div>

                  {stlMateras.length === 0 ? (
                    <p className="font-mono text-xs text-[#8C8C87] text-center py-6 border border-dashed border-[#EAE5DC] bg-[#FAF8F5]">
                      No hay modelos STL subidos actualmente. Sube una Foto + archivo .STL arriba para crear una ficha.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {stlMateras.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-3 p-2.5 border border-[#EAE5DC] bg-[#FDFCFA] text-xs font-mono">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 shrink-0 border border-[#EAE5DC] bg-[#FAF8F5] overflow-hidden flex items-center justify-center">
                              {m.imagenUrl ? (
                                <img src={m.imagenUrl} alt={m.nombre} className="w-full h-full object-cover" />
                              ) : (
                                <Box className="w-4 h-4 text-[#8C7A5E]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <strong className="block truncate">{m.nombre} — ${m.precio.toLocaleString('es-CO')} COP</strong>
                              <span className="block text-[10px] text-[#8C8C87] truncate">
                                {m.imagenUrl ? 'Foto + ' : ''}STL: {m.archivo}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              title="Ver ficha Foto + 3D"
                              onClick={() => {
                                const prod = allProducts.find((p) => p.id === m.id);
                                if (prod) {
                                  adminDialogRef.current?.close();
                                  openProductDetail(prod);
                                }
                              }}
                              className="p-1.5 border border-[#EAE5DC] hover:border-[#111313] text-[#111313] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Eliminar modelo"
                              onClick={() => handleDeleteStl(m.id, m.nombre)}
                              className="p-1.5 text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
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
            )}

            {adminTab === 'orders' && (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {adminOrders.length === 0 ? (
                  <p className="font-mono text-xs text-[#8C8C87] text-center py-6">No hay pedidos registrados aún.</p>
                ) : (
                  adminOrders.map((o) => (
                    <div key={o.id} className="p-3 border border-[#EAE5DC] bg-[#FAF8F5] text-xs space-y-1">
                      <div className="flex justify-between font-mono font-bold">
                        <span>{o.orderNumber}</span>
                        <span className="text-[#8C7A5E]">{o.status}</span>
                      </div>
                      <p className="text-[#5C5C57]">Cliente: {o.customer.fullName} · {o.customer.phone}</p>
                      <p className="font-mono">Total: ${o.total.toLocaleString('es-CO')} COP</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </dialog>

      {/* Chat Lateral IA conectado a n8n + Gemini + PostgreSQL */}
      <CrudaAiChatDrawer
        isOpen={isAiChatOpen}
        onOpen={() => setIsAiChatOpen(true)}
        onClose={() => setIsAiChatOpen(false)}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-20 right-6 z-50 bg-[#111313] text-[#FDFCFA] font-mono text-xs px-4 py-2.5 border border-[#B6A17E]/40 shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
