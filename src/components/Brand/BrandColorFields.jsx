import { useState } from 'react';

const PALETTE = [
  { name: 'Rojo', hex: '#C8102E' },
  { name: 'Vinotinto', hex: '#6A1B3D' },
  { name: 'Azul rey', hex: '#003DA5' },
  { name: 'Azul marino', hex: '#0D3B53' },
  { name: 'Verde', hex: '#1B7A3A' },
  { name: 'Verde bosque', hex: '#0B3D2E' },
  { name: 'Naranja', hex: '#E87722' },
  { name: 'Dorado', hex: '#C4A35A' },
  { name: 'Amarillo', hex: '#F5C518' },
  { name: 'Negro', hex: '#161616' },
  { name: 'Blanco', hex: '#F4F4F4' },
  { name: 'Morado', hex: '#5E2B8C' },
  { name: 'Celeste', hex: '#00A3E0' },
  { name: 'Gris', hex: '#3D3D3D' },
  { name: 'Rosa', hex: '#E31C79' },
  { name: 'Café', hex: '#6F4E37' },
];

const LEAGUE_BLUE = '#16628A';
const LEAGUE_BLUE_DARK = '#0D3B53';

export function normalizeHex(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  let hex = value.startsWith('#') ? value.slice(1) : value;
  if (hex.length === 3) {
    hex = hex.split('').map((char) => char + char).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return '';
  return `#${hex.toUpperCase()}`;
}

function channel(hex, offset) {
  return parseInt(hex.slice(offset, offset + 2), 16);
}

function linearize(channelValue) {
  const value = channelValue / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const color = normalizeHex(hex);
  if (!color) return 0;
  return (
    0.2126 * linearize(channel(color, 1)) +
    0.7152 * linearize(channel(color, 3)) +
    0.0722 * linearize(channel(color, 5))
  );
}

export function contrastOn(hex) {
  return luminance(hex) > 0.55 ? '#111111' : '#FFFFFF';
}

function rgbToHsl(r, g, b) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const light = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: light };
  const delta = max - min;
  const saturation = light > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue = 0;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return { h: hue / 6, s: saturation, l: light };
}

function hueToRgb(p, q, t) {
  let next = t;
  if (next < 0) next += 1;
  if (next > 1) next -= 1;
  if (next < 1 / 6) return p + (q - p) * 6 * next;
  if (next < 1 / 2) return q;
  if (next < 2 / 3) return p + (q - p) * (2 / 3 - next) * 6;
  return p;
}

export function darkenHex(hex, amount = 0.22) {
  const color = normalizeHex(hex);
  if (!color) return '';
  const { h, s, l } = rgbToHsl(channel(color, 1), channel(color, 3), channel(color, 5));
  const light = Math.max(0, l - amount);
  const q = light < 0.5 ? light * (1 + s) : light + s - light * s;
  const p = 2 * light - q;
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
  return `#${toHex(hueToRgb(p, q, h + 1 / 3))}${toHex(hueToRgb(p, q, h))}${toHex(hueToRgb(p, q, h - 1 / 3))}`.toUpperCase();
}

export function brandColorPayload(colors) {
  const primary = normalizeHex(colors?.primaryColor);
  if (!primary) {
    return { primaryColor: null, primaryColorDark: null, onPrimaryColor: null };
  }
  return {
    primaryColor: primary,
    primaryColorDark: normalizeHex(colors?.primaryColorDark) || null,
    onPrimaryColor: normalizeHex(colors?.onPrimaryColor) || null,
  };
}

export function appendBrandColors(formData, colors) {
  const payload = brandColorPayload(colors);
  formData.append('primaryColor', payload.primaryColor || '');
  formData.append('primaryColorDark', payload.primaryColorDark || '');
  formData.append('onPrimaryColor', payload.onPrimaryColor || '');
}

export default function BrandColorFields({
  primaryColor,
  primaryColorDark,
  onPrimaryColor,
  onChange,
  disabled = false,
  hint,
}) {
  const [customHex, setCustomHex] = useState('');
  const primary = normalizeHex(primaryColor);
  const letters = normalizeHex(onPrimaryColor) || (primary ? contrastOn(primary) : '#FFFFFF');
  const dark = normalizeHex(primaryColorDark) || (primary ? darkenHex(primary) : LEAGUE_BLUE_DARK);
  const bar = primary || LEAGUE_BLUE;
  const tooLight = Boolean(primary) && luminance(primary) > 0.82;
  const customIsInvalid = customHex.trim() !== '' && !normalizeHex(customHex);

  const emit = (next) => {
    onChange({
      primaryColor: next.primaryColor ?? primaryColor ?? '',
      primaryColorDark: next.primaryColorDark ?? primaryColorDark ?? '',
      onPrimaryColor: next.onPrimaryColor ?? onPrimaryColor ?? '',
    });
  };

  const choosePrimary = (hex) => {
    const next = normalizeHex(hex);
    if (!next) return;
    setCustomHex(next);
    emit({
      primaryColor: next,
      primaryColorDark: '',
      onPrimaryColor: contrastOn(next),
    });
  };

  return (
    <div className="mb-3">
      <label className="form-label">Colores de la institución</label>
      <div className="border rounded p-3">
        <div className="d-flex flex-wrap gap-3 align-items-start">
          <div style={{ width: 220, borderRadius: 16, overflow: 'hidden', background: dark, flex: '0 0 auto' }}>
            <div style={{ background: bar, color: letters, padding: '12px 14px', fontWeight: 700 }}>
              League Basket
            </div>
            <div style={{ color: letters, padding: '14px' }}>
              <div style={{ opacity: 0.85, fontSize: 13 }}>Menú</div>
              <div style={{ marginTop: 8, fontWeight: 600 }}>Inicio</div>
            </div>
          </div>

          <div className="flex-grow-1">
            <div className="d-flex flex-wrap gap-2 mb-2">
              {PALETTE.map((color) => {
                const selected = primary === color.hex;
                return (
                  <button
                    key={color.hex}
                    type="button"
                    title={color.name}
                    aria-label={color.name}
                    disabled={disabled}
                    onClick={() => choosePrimary(color.hex)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: color.hex,
                      border: selected ? '2px solid #111' : '1px solid rgba(0,0,0,0.2)',
                      boxShadow: selected ? '0 0 0 2px #fff inset' : 'none',
                    }}
                  />
                );
              })}
            </div>

            <div className="row g-2 align-items-end">
              <div className="col-sm-7">
                <label className="form-label small mb-1">Color personalizado</label>
                <div className="input-group">
                  <input
                    type="color"
                    className="form-control form-control-color"
                    value={primary || LEAGUE_BLUE}
                    disabled={disabled}
                    aria-label="Elegir color"
                    onChange={(event) => choosePrimary(event.target.value)}
                  />
                  <input
                    type="text"
                    className={`form-control ${customIsInvalid ? 'is-invalid' : ''}`}
                    placeholder="#C8102E"
                    value={customHex || primary}
                    disabled={disabled}
                    onChange={(event) => {
                      const next = event.target.value;
                      setCustomHex(next);
                      const normalized = normalizeHex(next);
                      if (normalized) choosePrimary(normalized);
                    }}
                  />
                </div>
                {customIsInvalid && (
                  <div className="invalid-feedback d-block">Ese código no es válido. Se ignorará al guardar.</div>
                )}
              </div>
              <div className="col-sm-5">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100"
                  disabled={disabled}
                  onClick={() => {
                    setCustomHex('');
                    emit({ primaryColor: '', primaryColorDark: '', onPrimaryColor: '' });
                  }}
                >
                  Usar azul League Basket
                </button>
              </div>
            </div>

            <div className="mt-3">
              <div className="small text-muted mb-1">Letras e iconos</div>
              <div className="btn-group" role="group" aria-label="Color de letras">
                <button
                  type="button"
                  className={`btn btn-sm ${letters === '#FFFFFF' ? 'btn-dark' : 'btn-outline-dark'}`}
                  disabled={disabled || !primary}
                  onClick={() => emit({ onPrimaryColor: '#FFFFFF' })}
                >
                  Blancas
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${letters === '#111111' ? 'btn-dark' : 'btn-outline-dark'}`}
                  disabled={disabled || !primary}
                  onClick={() => emit({ onPrimaryColor: '#111111' })}
                >
                  Negras
                </button>
              </div>
            </div>

            <details className="mt-3">
              <summary className="small">Ajustar el tono oscuro del menú</summary>
              <div className="d-flex gap-2 align-items-center mt-2">
                <input
                  type="color"
                  className="form-control form-control-color"
                  value={dark || LEAGUE_BLUE_DARK}
                  disabled={disabled || !primary}
                  aria-label="Tono oscuro"
                  onChange={(event) => emit({ primaryColorDark: normalizeHex(event.target.value) })}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={disabled || !primary}
                  onClick={() => emit({ primaryColorDark: '' })}
                >
                  Automático
                </button>
              </div>
            </details>
          </div>
        </div>

        {tooLight && (
          <div className="alert alert-warning py-2 mt-3 mb-0">
            Ese color es muy claro. En el teléfono las letras pasan a negro y la barra puede verse lavada.
          </div>
        )}
        <small className="text-muted d-block mt-2">
          {hint ||
            'Opcional. Si lo dejas vacío, la app sigue con el azul de League Basket. Con el color principal alcanza: el tono oscuro y las letras se calculan solos.'}
        </small>
      </div>
    </div>
  );
}
