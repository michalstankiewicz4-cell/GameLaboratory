// Cel rysowania renderera na czas przebiegu pośredniego: zapamiętany razem ze ścianką sześcianu i poziomem mipmapy.
// keepTarget(renderer) → przywróć() — wołać w finally; samo setRenderTarget(poprzedni) wraca zawsze do ścianki 0 i poziomu 0
export function keepTarget(renderer) {
  const t = renderer.getRenderTarget(), face = renderer.getActiveCubeFace ? renderer.getActiveCubeFace() : 0, mip = renderer.getActiveMipmapLevel ? renderer.getActiveMipmapLevel() : 0;
  return () => renderer.setRenderTarget(t, face, mip);
}
