import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Phone, MessageCircle, ArrowLeft, X, Copy, Check, ShoppingBag } from 'lucide-react';
import { useNotepad } from '../context/NotepadContext';
import api, { getImageUrl } from '../utils/api';
import ScreenshotProtection from '../components/ScreenshotProtection';
import './ItemDetail.css';

const ItemDetail = () => {
  const { addToNotepad } = useNotepad();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isFromPro = Boolean(location.state?.fromPro);
  const [item, setItem] = useState(null);
  const [isProCategory, setIsProCategory] = useState(false);
  const [settings, setSettings] = useState({ phoneNumber: '', whatsappNumber: '' });
  const [mainImage, setMainImage] = useState('');
  const [isZoomed, setIsZoomed] = useState(false);
  const [showCallMenu, setShowCallMenu] = useState(false);
  const [itemNoCopied, setItemNoCopied] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const handleCopyItemNo = () => {
    navigator.clipboard.writeText(item.itemNumber);
    setItemNoCopied(true);
    setTimeout(() => setItemNoCopied(false), 2000);
  };

  const handleAddToOrder = () => {
    if (item) {
      addToNotepad(item, true);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    }
  };
  
  const phoneNumbers = settings.phoneNumber ? settings.phoneNumber.split(',').map(n => n.trim()).filter(n => n) : [];

  useEffect(() => {
    fetchItem();
    fetchSettings();
  }, [id]);

  const fetchItem = async () => {
    try {
      const [{ data }, categoriesRes] = await Promise.all([
        api.get(`/items/${id}`),
        api.get('/categories?isPro=true').catch(() => ({ data: [] }))
      ]);
      setItem(data);
      if (data?.category && Array.isArray(categoriesRes?.data)) {
        const matchesProCat = categoriesRes.data.some(
          (cat) => cat.isPro && cat.name === data.category
        );
        setIsProCategory(matchesProCat);
      }
      if (data.images && data.images.length > 0) {
        setMainImage(getImageUrl(data.images[0]));
      }
      
      // Dynamic SEO update
      if (data) {
        document.title = `${data.name} | The Thushi Jewellery`;
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription) {
          metaDescription.setAttribute('content', `Buy ${data.name} - ${data.description || 'Exquisite jewellery from our collection'}. Item No: ${data.itemNumber}.`);
        }
      }
    } catch (error) {
      console.error('Failed to load item detail');
    }
  };

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(data);
    } catch (error) {
      console.error('Settings error');
    }
  };

  const isProProtected = isFromPro || Boolean(item?.isPro) || isProCategory;
  let proWatermarkLabel = 'THE THUSHI • PRO PROTECTED';
  try {
    const storedJeweller = JSON.parse(localStorage.getItem('jewellerInfo') || 'null');
    if (storedJeweller) {
      proWatermarkLabel = `${storedJeweller.shopName || storedJeweller.name || storedJeweller.jewellerId || 'VIP'} • THE THUSHI PRO`;
    }
  } catch (_) {}

  if (!item) {
    return (
      <>
        <ScreenshotProtection active={isFromPro} watermarkLabel={proWatermarkLabel} />
        <div className="loading">Loading...</div>
      </>
    );
  }

  const handleWhatsApp = () => {
    const text = `Hello, I am interested in Item No: #${item.itemNumber} from ${settings.siteTitle || 'The Thushi'}.\n\nName: ${item.name}\nWeight: ${item.weightRange}`;
    const url = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCallClick = () => {
    if (phoneNumbers.length === 1) {
      window.location.href = `tel:${phoneNumbers[0]}`;
    } else if (phoneNumbers.length > 1) {
      setShowCallMenu(!showCallMenu);
    }
  };



  return (
    <div className="item-detail-container animate-fade-in">
      <ScreenshotProtection active={isProProtected} watermarkLabel={proWatermarkLabel} />
      <button className="back-btn" onClick={() => navigate(-1)}>
        <ArrowLeft size={20} /> Back to Catalog
      </button>

      <div className="item-detail-grid">
        <div className="item-gallery">
          <motion.div
            className="main-image-container"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            key={mainImage}
            onClick={() => setIsZoomed(true)}
          >
            <img 
              src={mainImage} 
              alt="" 
              className="bg-blur" 
              aria-hidden="true" 
            />
            <img 
              src={mainImage} 
              alt={`${item.name} - ${item.category} ${item.metal || 'Gold'} Jewellery`} 
              className="main-image" 
            />
          </motion.div>
          <div className="thumbnail-list">
            {item.images.map((img, i) => (
              <div
                key={i}
                className={`thumbnail ${mainImage === getImageUrl(img) ? 'active' : ''}`}
                onClick={() => setMainImage(getImageUrl(img))}
              >
                <img src={getImageUrl(img)} alt={`${item.name} Thumbnail ${i + 1}`} loading="lazy" />
              </div>
            ))}
          </div>
        </div>

        <div className="item-info">
          <h1>{item.name}</h1>
          <div
            className="sku-badge badge-copyable"
            onClick={handleCopyItemNo}
            title="Click to copy item number"
            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {itemNoCopied ? <Check size={14} /> : <Copy size={14} />}
            Item No: <span>{item.itemNumber}</span>
            {itemNoCopied && <span style={{ color: 'var(--primary-color)', fontWeight: 600, fontSize: '0.85rem' }}>Copied!</span>}
          </div>

          <div className="details-section">
            <p className="weight"><strong>Weight Range:</strong> {item.weightRange}</p>
            <p className="category"><strong>Category:</strong> {item.category}</p>
            <p className="category"><strong>Metal:</strong> {item.metal || 'Gold'}</p>
            <p className="category">
              <strong>Stock Status:</strong>{' '}
              {item.inStock ? (
                <span style={{ color: '#22c55e', fontWeight: 700 }}>✓ Available in Stock (Ready to Deliver)</span>
              ) : (
                <span style={{ color: 'var(--text-muted, #aaa)' }}>Made to Order</span>
              )}
            </p>
          </div>

          <div className="description">
            <h3>Description</h3>
            <p>{item.description || "An exquisitely crafted piece from our premium collection, designed to resonate with timeless elegance."}</p>
          </div>

          <div className="action-buttons" style={{ flexWrap: 'wrap', position: 'relative' }}>
            {phoneNumbers.length > 0 && (
              <div style={{ position: 'relative' }}>
                <button className="btn btn-primary call-btn" onClick={handleCallClick}>
                  <Phone size={20} /> Call Now
                </button>
                {showCallMenu && (
                  <div className="call-menu" style={{ position: 'absolute', top: '100%', left: 0, marginTop: '8px', background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.5rem', zIndex: 10, boxShadow: '0 4px 15px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '160px' }}>
                    {phoneNumbers.map((num, idx) => (
                      <button key={idx} onClick={() => window.location.href = `tel:${num}`} style={{ background: 'transparent', border: 'none', color: 'var(--text-color)', padding: '0.5rem', cursor: 'pointer', textAlign: 'left', borderRadius: '4px', display: 'flex', alignItems: 'center' }} onMouseOver={e => e.currentTarget.style.color = 'var(--primary-color)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-color)'}>
                         <Phone size={14} style={{ marginRight: '8px' }}/> {num}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              className={`btn btn-primary add-order-btn ${isAdded ? 'added' : ''}`}
              onClick={handleAddToOrder}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              {isAdded ? <Check size={20} /> : <ShoppingBag size={20} />}
              {isAdded ? 'Added to Order!' : 'Add to Order Notepad'}
            </button>
            <button className="btn whatsapp-btn" onClick={handleWhatsApp}>
              <MessageCircle size={20} /> WhatsApp Chat
            </button>
          </div>

          <div className="trust-badges">
            <p>100% Authentic Jewellery</p>
            <p>Certified Craftsmanship</p>
          </div>
        </div>
      </div>

      {/* Zoom Modal */}
      {isZoomed && (
        <div className="zoom-modal" onClick={() => setIsZoomed(false)}>
          <button className="close-zoom" onClick={(e) => { e.stopPropagation(); setIsZoomed(false); }}>
            <X size={32} />
          </button>
          <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img src={mainImage} alt={item.name} className="zoomed-image" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemDetail;
