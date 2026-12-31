// The player and silent gallery use the same switches and saved rules.
export function framing(query) {
  const box = document.getElementById('framing')
  const center = document.getElementById('movingCenter')
  const zoom = document.getElementById('zoom')
  center.checked = query.get('movingCenter') === '1'
  zoom.checked = query.get('zoom') !== '0'
  return {
    show(study) {
      box.hidden = study !== 'Kaleidoblot'
    },
    values() {
      if (!box.hidden) return { movingCenter: center.checked, zoom: zoom.checked }
    },
    link(params) {
      if (!box.hidden) {
        if (center.checked) params.set('movingCenter', '1')
        if (!zoom.checked) params.set('zoom', '0')
      }
    },
    restore(data) {
      // Drawings saved before these controls always moved and zoomed.
      center.checked = data.movingCenter !== false
      zoom.checked = data.zoom !== false
    },
  }
}
