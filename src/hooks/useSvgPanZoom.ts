import svgPanZoom from 'svg-pan-zoom'

// pan-zoom binds to the real <svg> rendered inside the container div
export const useSvgPanZoom = (
  containerId: SVGElement['id'],
  options: SvgPanZoom.Options = {}
) => {
  const svg = document.getElementById(containerId)?.querySelector('svg')
  if (!svg) {
    throw new Error(`useSvgPanZoom: no <svg> found in #${containerId}`)
  }
  return svgPanZoom(svg, options)
}

// svg-pan-zoom moves all root children into a viewport <g> then reads getBBox —
// a forced reflow on big scores. Pre-wrapping the group avoids the move entirely.
export const prepareSvgViewport = (svg: string): string => {
  if (!svg || svg.includes('svg-pan-zoom_viewport')) return svg
  const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)
  // end of root <svg> open tag (skips a leading <?xml?> declaration)
  const rootOpenEnd = svg.indexOf('>', svg.indexOf('<svg')) + 1
  const bodyStart = defs?.index !== undefined ? defs.index + defs[0].length : rootOpenEnd
  const bodyEnd = svg.lastIndexOf('</svg>')
  if (bodyEnd <= bodyStart) return svg
  return (
    svg.slice(0, bodyStart) +
    '<g class="svg-pan-zoom_viewport">' +
    svg.slice(bodyStart, bodyEnd) +
    '</g>' +
    svg.slice(bodyEnd)
  )
}
