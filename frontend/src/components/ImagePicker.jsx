import { useState, useRef } from 'react';
import api, { mediaUrl } from '../services/api.js';
import { compressImageFile } from '../utils/compressImage.js';
import styles from './ImagePicker.module.css';

/**
 * Selector de imagen estilo Facebook: permite elegir foto desde la galería/cámara
 * del dispositivo o pegar una URL externa, mostrando vista previa inmediata.
 */
export default function ImagePicker({
  value = '',
  onChange,
  token,
  variant = 'photo',
  label = 'Imagen',
  hint = '',
  maxDim,
}) {
  const [mode, setMode] = useState(
    value && /^https?:\/\//i.test(value) ? 'url' : 'file'
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [imgBroken, setImgBroken] = useState(false);
  const fileInputRef = useRef(null);

  const effectiveMaxDim = maxDim || (variant === 'avatar' ? 600 : 1200);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploading(true);
    try {
      const processed = await compressImageFile(file, { maxDim: effectiveMaxDim });
      const res = await api.upload(processed, token);
      setImgBroken(false);
      onChange?.(res.url);
    } catch (err) {
      setError(err.message || 'No se pudo subir la imagen');
    } finally {
      setUploading(false);
    }
  };

  const handleUrlChange = (e) => {
    setError('');
    setImgBroken(false);
    onChange?.(e.target.value);
  };

  const handleClear = () => {
    setError('');
    setImgBroken(false);
    onChange?.('');
  };

  const previewSrc = mediaUrl(value);

  return (
    <div className={styles.wrap}>
      {label && <label className={styles.label}>{label}</label>}

      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          className={`${styles.tab} ${mode === 'file' ? styles.tabActive : ''}`}
          onClick={() => { setMode('file'); setError(''); }}
        >
          📁 Galería / Cámara
        </button>
        <button
          type="button"
          className={`${styles.tab} ${mode === 'url' ? styles.tabActive : ''}`}
          onClick={() => { setMode('url'); setError(''); }}
        >
          🔗 Pegar URL
        </button>
      </div>

      {value && previewSrc && !imgBroken && (
        <div className={variant === 'avatar' ? styles.avatarPreviewBox : styles.photoPreviewBox}>
          <img
            src={previewSrc}
            alt={label || 'Vista previa'}
            className={variant === 'avatar' ? styles.avatarPreview : styles.photoPreview}
            onError={() => setImgBroken(true)}
          />
          <div className={styles.previewActions}>
            {mode === 'file' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                🔄 Cambiar
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={uploading}
              onClick={handleClear}
            >
              ✕ Quitar
            </button>
          </div>
        </div>
      )}

      {mode === 'file' ? (
        <div className={styles.uploadZone}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className={styles.hiddenInput}
            onChange={handleFileChange}
          />
          {(!value || imgBroken) && (
            <button
              type="button"
              className={styles.uploadBtn}
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className={styles.uploadIcon}>{uploading ? '⏳' : '🖼️'}</span>
              <span>
                {uploading
                  ? 'Subiendo foto...'
                  : 'Elegir foto de galería o tomar foto'}
              </span>
            </button>
          )}
          {uploading && value && (
            <p className={styles.uploadingText}>⏳ Subiendo nueva foto...</p>
          )}
        </div>
      ) : (
        <input
          type="url"
          className="form-control"
          placeholder="https://ejemplo.com/mi-foto.jpg"
          value={value}
          onChange={handleUrlChange}
        />
      )}

      {hint && <small className={styles.hint}>{hint}</small>}
      {error && <p className="error-msg" style={{ margin: 0 }}>{error}</p>}
    </div>
  );
}
