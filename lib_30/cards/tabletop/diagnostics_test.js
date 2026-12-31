import { TabletopDiagnostics } from "./tabletop.js";

describe("DIAGNOSTICS", () => {
  it("Settings for a production build!", () => {
    expect(TabletopDiagnostics.autoPlay).toBe(false);
    expect(TabletopDiagnostics.showGrid).toBe(false);
    expect(TabletopDiagnostics.showVoids).toBe(false);
    expect(TabletopDiagnostics.showAdSpots).toBe(false);
    expect(TabletopDiagnostics.showWindowMetrics).toBe(false);
  });
});