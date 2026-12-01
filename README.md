# TripletEnT Studio

**Live Web Application:** [https://sripatijana.github.io/tripletent/](https://sripatijana.github.io/tripletent/)

**TripletEnT Studio** is a free, zero-server photochemical compatibility workbench that predicts **Dexter Triplet Energy Transfer (`EnT`)** feasibility vs. competing **Single-Electron Transfer (`SET` photoredox)** across 20 Ir, Ru, and organic triplet sensitizers directly in the browser.

---

## Key Capabilities

1. **Quantum Photophysical & Electrochemical Substrate Estimation (`STO-3G`)**
   - Computes 3D `STO-3G` molecular orbitals (`HC = SCE`), spatial `HOMO–LUMO` exchange overlap $\Lambda_{HL}$, adiabatic/vertical triplet energy $E_T(T_1)$, singlet UV absorption cutoff $\lambda_{\text{onset}}$, ground-state redox potentials ($E_{\text{ox}}, E_{\text{red}}$ vs. SCE), and real-space 3D $T_1$ biradical spin-density lobes (`.cube`).

2. **20-Photocatalyst Dexter `EnT` vs. Rehm–Weller `SET` Compatibility Matrix**
   - Evaluates Sandros diffusion-limited Dexter energy-transfer rate constants ($k_{\text{EnT}}$), Stern–Volmer triplet quenching efficiency ($\Phi_{\text{EnT}}$) at user-specified concentration and catalyst triplet lifetime ($\tau_T$), Rehm–Weller excited-state electron-transfer competition ($\Delta G_{\text{SET,ox}}, \Delta G_{\text{SET,red}}$), and Kessil LED wavelength compatibility (`365–550 nm`).

3. **Contra-Thermodynamic $E \to Z$ Alkene Photoisomerization Predictor**
   - Models photostationary state (`Z : E` PSS) enrichment across the $\Delta E_T$ window between planar $E$-alkenes and sterically twisted $Z$-alkenes.

4. **Bimolecular Cross-`[2+2]` & Radical-Relay Sensitization Orthogonality**
   - Checks selective triplet sensitization of one reaction component in the presence of an alkene, imine, or somophile trap without competitive `EnT` or `SET` quenching.

---

## Author & License

Built by **Dr. Sripati Jana** ([sripatijana.github.io](https://sripatijana.github.io/)). Released under the [MIT License](LICENSE).
