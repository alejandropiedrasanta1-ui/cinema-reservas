import "./socio-form.css";
import { shrinkImage } from "@/lib/imageTools";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { createSocio, updateSocio, uploadSocioPhoto } from "@/lib/api";
import { Aperture, Camera, CheckCircle2, Loader2, UserCheck, Video, X } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/context/SettingsContext";
import { celebrateSocio } from "@/lib/celebrations";
import { apiMsg } from "@/lib/apiMsg";

const ROLES = [{ key: "Fotógrafo", icon: Aperture }, { key: "Videógrafo", icon: Video }, { key: "Asistente", icon: UserCheck }];

export default function SocioForm({ socio, onClose, onSaved }) {
  const { toast } = useToast();
  const { socioFieldsVisibility } = useSettings();
  const sf = socioFieldsVisibility || {};
  const isEdit = !!socio;

  const [saving, setSaving]             = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile]       = useState(null);

  // Lock body scroll while modal open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const [form, setForm] = useState({
    name: "", role: "Fotógrafo", phone: "", email: "", notes: "", rate_per_event: "",
  });

  useEffect(() => {
    if (socio) {
      setForm({
        name: socio.name || "",
        role: socio.role || "Fotógrafo",
        phone: socio.phone || "",
        email: socio.email || "",
        notes: socio.notes || "",
        rate_per_event: socio.rate_per_event || "",
      });
      if (socio.photo && socio.photo_content_type)
        setPhotoPreview(`data:${socio.photo_content_type};base64,${socio.photo}`);
    }
  }, [socio]);

  const set = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }));

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!form.name.trim()) { toast({ title: "Nombre requerido", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(), role: form.role,
        phone: form.phone || null, email: form.email || null, notes: form.notes || null,
        rate_per_event: form.rate_per_event !== "" && form.rate_per_event !== null ? parseFloat(form.rate_per_event) || 0 : null,
      };
      let saved;
      if (isEdit) saved = await updateSocio(socio.id, payload);
      else        saved = await createSocio(payload);
      if (photoFile) {
        // el socio ya esta guardado: si falla la foto, avisar pero NO dejar el formulario
        // abierto (al reintentar se creaba un socio duplicado)
        try { await uploadSocioPhoto(saved.id, await shrinkImage(photoFile, { max: 512 })); }
        catch (perr) { toast({ title: "Socio guardado, pero la foto no se subió", description: apiMsg(perr), variant: "destructive" }); }
      }
      if (isEdit) toast({ title: "Socio actualizado" });
      else {
        toast({ title: "Socio agregado" });
        celebrateSocio();
      }
      onSaved();
    } catch (err) {
      toast({ title: "Error al guardar", description: apiMsg(err), variant: "destructive" });
    } finally { setSaving(false); }
  };

  const title = isEdit ? "Editar socio" : "Nuevo socio";
  const submitLabel = saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear socio";

  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", tecla); return () => window.removeEventListener("keydown", tecla);
  }, [onClose]);

  const campo = (k, nombre, extra = {}) => sf[k] !== false && (
    <label className="socio-campo" key={k}><span>{nombre}</span><input value={form[k]} onChange={set(k)} data-testid={`input-socio-${k}`} {...extra} /></label>
  );
  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}
      className="socio-velo fixed inset-0 z-100 flex items-center justify-center px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-testid="socio-form">
      <motion.div initial={{ opacity: 0, scale: 0.97, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
        className="socio-caja relative w-full max-w-2xl my-auto" role="dialog" aria-modal="true" aria-labelledby="socio-titulo">
        <header>
          <h2 id="socio-titulo">{title}</h2>
          <button type="button" onClick={onClose} className="socio-cerrar" aria-label="Cerrar" data-testid="cancel-socio-btn"><X size={20} /></button>
        </header>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-6 items-start">
          {sf.photo !== false && (
            <label className="socio-foto shrink-0" data-testid="socio-photo-label">
              {photoPreview ? <img src={photoPreview} alt="" decoding="async" /> : <><Camera size={30} strokeWidth={1.8} />Agregar foto</>}
              <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoChange} data-testid="socio-photo-input" />
            </label>
          )}
          <div className="flex-1 w-full grid gap-4">
            <label className="socio-campo"><span>Nombre</span><input value={form.name} onChange={set("name")} required autoFocus data-testid="input-socio-name" /></label>
            <fieldset className="socio-roles"><legend>Rol</legend><div>
              {ROLES.map(({ key, icon: Icon }) => (
                <button key={key} type="button" aria-pressed={form.role === key} onClick={() => setForm((p) => ({ ...p, role: key }))} data-testid={`role-${key.toLowerCase()}`}><Icon size={24} strokeWidth={2} />{key}</button>
              ))}
            </div></fieldset>
            <div className="grid sm:grid-cols-2 gap-4">{campo("phone", "Teléfono", { type: "tel" })}{campo("email", "Correo", { type: "email" })}</div>
            {campo("rate_per_event", "Tarifa por evento", { inputMode: "decimal", placeholder: "0" })}{campo("notes", "Notas")}
            <button type="submit" disabled={saving} className="socio-guardar" data-testid="submit-socio-btn">{saving ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}{submitLabel}</button>
          </div>
        </form>
      </motion.div>
    </motion.div>,
    document.body
  );
}
