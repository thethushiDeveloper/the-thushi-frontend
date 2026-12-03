import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { getImageUrl } from '../utils/api';

const ItemImageRedirect = () => {
  const { id } = useParams();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadAndOpenImage = async () => {
      try {
        const { data } = await api.get(`/items/${encodeURIComponent((id || '').trim())}`);
        const rawImg = data?.images?.[0] || data?.image;
        const imgUrl = getImageUrl(rawImg);

        if (imgUrl && active) {
          window.location.replace(imgUrl);
        } else if (active) {
          setError(true);
        }
      } catch (err) {
        if (active) setError(true);
      }
    };

    if (id) {
      loadAndOpenImage();
    } else {
      setError(true);
    }

    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
        <p style={{ fontSize: '1.05rem', color: 'var(--text-muted, #888)' }}>
          Product image could not be found for Item #{id}.
        </p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <p style={{ fontSize: '1rem', color: 'var(--text-muted, #888)' }}>Opening product image...</p>
    </div>
  );
};

export default ItemImageRedirect;
