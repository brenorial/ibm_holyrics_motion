// A superfície visível é persistente. Durante a busca do loop o decodificador
// pode ficar sem dados por alguns quadros, mas o painel mantém a última imagem.
export function videoLoop(url, onError) {
  const video = document.createElement('video')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  let stopped = false, frame
  function draw() {
    if (stopped) return
    if (!video.seeking && video.readyState >= video.HAVE_CURRENT_DATA &&
        video.videoWidth && video.videoHeight) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }
      ctx.drawImage(video, 0, 0)
    }
    frame = video.requestVideoFrameCallback(draw)
  }
  function dispose() {
    stopped = true
    if (frame !== undefined) video.cancelVideoFrameCallback(frame)
    video.onerror = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    canvas.remove()
  }
  function fail() {
    if (stopped) return
    dispose()
    onError()
  }
  video.muted = true
  video.loop = true
  video.playsInline = true
  video.onerror = fail
  video.src = url
  frame = video.requestVideoFrameCallback(draw)
  video.play().catch(fail)
  return { element: canvas, dispose }
}
