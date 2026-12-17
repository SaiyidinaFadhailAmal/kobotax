declare module "vanta/dist/vanta.fog.min" {
  interface VantaFogEffect {
    destroy: () => void;
    setOptions: (options: Record<string, unknown>) => void;
  }

  function FOG(options: Record<string, unknown>): VantaFogEffect;
  export default FOG;
}
