import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Plus, Save, X } from 'lucide-react';
import { urlImagenProducto } from '../utils/format';

const empty = {
  nombre: '',
  descripcion: '',
  precio: '',
  stock: '',
  id_categoria: ''
};

const MAX_IMAGEN = 2 * 1024 * 1024;

export default function ProductoForm({ editing, categorias, onSubmit, onCancel }) {
  const [form, setForm] = useState(empty);
  const [imagenFile, setImagenFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  function limpiarImagen() {
    setImagenFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // Cada vez que se elige un producto para editar (o se cancela) se rellena el formulario
  useEffect(() => {
    setForm(
      editing
        ? {
            nombre: editing.nombre,
            descripcion: editing.descripcion || '',
            precio: String(editing.precio),
            stock: String(editing.stock),
            id_categoria: String(editing.id_categoria)
          }
        : empty
    );
    setPreview(editing ? urlImagenProducto(editing.imagen) : null);
    setFormError('');
    limpiarImagen();
  }, [editing]);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function changeImagen(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMAGEN) {
      setFormError('La imagen no puede superar los 2 MB');
      event.target.value = '';
      return;
    }

    setFormError('');
    setImagenFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function submit(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      await onSubmit({ ...form, imagenFile });

      // Solo se vacía el formulario si el guardado salió bien
      if (!editing) {
        setForm(empty);
        setPreview(null);
        limpiarImagen();
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="card form-grid">
      <h2>{editing ? 'Editar producto' : 'Nuevo producto'}</h2>

      {formError && (
        <p className="error">
          <AlertCircle size={16} />
          {formError}
        </p>
      )}

      <label className="form-field">
        <span>Nombre</span>
        <input
          name="nombre"
          value={form.nombre}
          onChange={change}
          maxLength={120}
          placeholder="Nombre del producto"
          required
        />
      </label>

      <label className="form-field">
        <span>Descripción (opcional)</span>
        <textarea
          name="descripcion"
          rows="3"
          value={form.descripcion}
          onChange={change}
          maxLength={2000}
          placeholder="Características del producto"
        />
      </label>

      <div className="form-row">
        <label className="form-field">
          <span>Precio (COP)</span>
          <input
            name="precio"
            type="number"
            min="0"
            step="any"
            value={form.precio}
            onChange={change}
            placeholder="0"
            required
          />
        </label>

        <label className="form-field">
          <span>Existencias</span>
          <input
            name="stock"
            type="number"
            min="0"
            step="1"
            value={form.stock}
            onChange={change}
            placeholder="0"
            required
          />
        </label>
      </div>

      <label className="form-field">
        <span>Categoría</span>
        <select
          name="id_categoria"
          value={form.id_categoria}
          onChange={change}
          required
        >
          <option value="" disabled>Selecciona una categoría</option>
          {categorias.map((categoria) => (
            <option key={categoria.id_categoria} value={categoria.id_categoria}>
              {categoria.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="image-upload-field">
        <span><ImagePlus size={16} /> Imagen del producto (jpg, png o webp, máx. 2 MB)</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={changeImagen}
        />
      </label>

      {preview && (
        <div className="image-preview">
          <img src={preview} alt="Vista previa" />
        </div>
      )}

      <div className="actions">
        <button type="submit" className={editing ? 'edit' : ''} disabled={submitting}>
          {editing ? <Save size={16} /> : <Plus size={16} />}
          {submitting ? 'Guardando...' : editing ? 'Actualizar' : 'Registrar'}
        </button>

        {editing && (
          <button type="button" className="secondary" onClick={onCancel} disabled={submitting}>
            <X size={16} />
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}