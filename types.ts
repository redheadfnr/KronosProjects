// Vorbereitung für den Editor (noch nicht eingebunden)
export type Layer =
  | { type: 'text'; id: string; text: string; color: string; x: number; y: number }
  | { type: 'image'; id: string; src: string; x: number; y: number; width: number }

export interface Template {
  id: string; name: string
  width: number; height: number; fps: number; durationMs: number
  layers: Layer[]
}

/** Vorschau und Export nutzen dieselbe Zeichenfunktion. */
export type RenderFrame = (ctx: CanvasRenderingContext2D, template: Template, timeMs: number) => void

export type ExportFormat = 'mp4' | 'mov-alpha'
export type Exporter = (template: Template, render: RenderFrame, format: ExportFormat) => Promise<Blob>
