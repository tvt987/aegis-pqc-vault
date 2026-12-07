import React, { startTransition, useDeferredValue, useMemo, useState } from 'react';
import {
  NTT_MODULUS_Q,
  NTT_PRIMITIVE_ROOT_ZETA,
  NTT_RING_DIMENSION_N,
  SECURITY_BIT_STRENGTH_LIST,
  multiplyAndVerifyNtt
} from '../engines/nttLatticeEngine';
import type { Lang } from '../i18n/translations';

type NttPresetId = 'NEGACYCLIC_WRAP' | 'SPARSE_PRIMES' | 'DENSE_256';

function buildPresetPolys(preset: NttPresetId, seedOffset: number): { a: number[]; b: number[] } {
  if (preset === 'NEGACYCLIC_WRAP') {
    const a = new Array<number>(256).fill(0);
    const b = new Array<number>(256).fill(0);
    a[255] = (1 + seedOffset) % NTT_MODULUS_Q;
    b[1] = 1;
    return { a, b };
  }
  if (preset === 'SPARSE_PRIMES') {
    return {
      a: [1 + seedOffset, 2, 3, 5, 7, 11, 13, 17],
      b: [19, 23, 29, 31, 37, 41, 43, 47]
    };
  }
  return {
    a: Array.from({ length: 256 }, (_, k) => (k * 73 + 19 + seedOffset * 13) % NTT_MODULUS_Q),
    b: Array.from({ length: 256 }, (_, k) => (k * 131 + 257 + seedOffset * 7) % NTT_MODULUS_Q)
  };
}

export const NttLatticeLabPanel: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [preset, setPreset] = useState<NttPresetId>('DENSE_256');
  const [seedOffset, setSeedOffset] = useState<number>(0);
  const deferredPreset = useDeferredValue(preset);
  const deferredSeedOffset = useDeferredValue(seedOffset);
  const isVi = lang === 'VI';

  const nttResult = useMemo(() => {
    const { a, b } = buildPresetPolys(deferredPreset, deferredSeedOffset);
    return multiplyAndVerifyNtt(a, b);
  }, [deferredPreset, deferredSeedOffset]);

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card accent-prussian">
          <div className="kpi-label">{isVi ? 'VÀNH ĐA THỨC FIPS 203' : 'FIPS 203 RING R_Q'}</div>
          <div className="kpi-value">Z_3329[X]/(X^256+1)</div>
          <div className="kpi-meta">
            N = {NTT_RING_DIMENSION_N} | q = {NTT_MODULUS_Q} | zeta = {NTT_PRIMITIVE_ROOT_ZETA}
          </div>
        </div>

        <div className="kpi-card accent-emerald">
          <div className="kpi-label">{isVi ? 'ĐỘ CHÍNH XÁC NTT' : 'NTT VS SCHOOLBOOK'}</div>
          <div className="kpi-value">
            {nttResult.matchesSchoolbookNegacyclic ? '100% EXACT' : 'MISMATCH'}
          </div>
          <div className="kpi-meta">InvNTT(NTT(a) * NTT(b)) == NegacyclicMul(a, b)</div>
        </div>

        <div className="kpi-card accent-gold">
          <div className="kpi-label">{isVi ? 'MÃ KIỂM TRA ĐA THỨC' : 'RING CHECKSUM'}</div>
          <div className="kpi-value">{nttResult.weightedChecksumMod1e9Plus7.toLocaleString()}</div>
          <div className="kpi-meta">MOD 1,000,000,007 · PARITY .NET 10</div>
        </div>

        <div className="kpi-card accent-emerald">
          <div className="kpi-label">{isVi ? 'ĐỘ BỀN ML-KEM-1024' : 'ML-KEM-1024 STRENGTH'}</div>
          <div className="kpi-value">232b Q-SVP</div>
          <div className="kpi-meta">CLASSICAL 256b | NIST CAT 5 | 0 SHOR BREAK</div>
        </div>
      </div>

      <div className="two-col-equal" style={{ marginBottom: 16 }}>
        {/* Left: Live FIPS 203 NTT Polynomial Multiplier mod q=3329 */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              {isVi
                ? 'BỘ NHÂN ĐA THỨC NTT FIPS 203 (MOD q=3329)'
                : 'FIPS 203 NTT POLYNOMIAL MULTIPLIER (MOD q=3329)'}
            </h3>
            <span className="spec-pill emerald">O(N LOG N) VERIFIED</span>
          </div>
          <div className="panel-body">
            <div className="btn-row" style={{ marginBottom: 12 }}>
              <button
                type="button"
                className={`btn sm ${preset === 'DENSE_256' ? 'active-toggle' : ''}`}
                onClick={() => {
                  startTransition(() => {
                    setPreset('DENSE_256');
                    setSeedOffset(0);
                  });
                }}
              >
                {isVi ? 'Đa Thức Đầy 256' : 'Dense 256-Coeff'}
              </button>
              <button
                type="button"
                className={`btn sm ${preset === 'SPARSE_PRIMES' ? 'active-toggle' : ''}`}
                onClick={() => {
                  startTransition(() => {
                    setPreset('SPARSE_PRIMES');
                    setSeedOffset(0);
                  });
                }}
              >
                {isVi ? 'Số Nguyên Tố Thưa' : 'Sparse Primes'}
              </button>
              <button
                type="button"
                className={`btn sm ${preset === 'NEGACYCLIC_WRAP' ? 'active-toggle' : ''}`}
                onClick={() => {
                  startTransition(() => {
                    setPreset('NEGACYCLIC_WRAP');
                    setSeedOffset(0);
                  });
                }}
              >
                X^255 * X = -1
              </button>
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>{isVi ? 'DỊCH HẠT GIỐNG ĐA THỨC' : 'POLYNOMIAL SEED PERTURBATION'}</span>
                <span className="control-val">OFFSET +{seedOffset}</span>
              </div>
              <input
                type="range"
                aria-label="NTT polynomial seed offset"
                className="range-input"
                min={0}
                max={64}
                step={1}
                value={seedOffset}
                onChange={(e) => setSeedOffset(Number(e.target.value))}
              />
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>{isVi ? '16 HỆ SỐ ĐẦU TIÊN (MOD 3329)' : 'FIRST 16 PRODUCT COEFFICIENTS (MOD 3329)'}</span>
                <span className="control-val">EXACT PARITY</span>
              </div>
              <div className="hex-field">
                [{nttResult.first16Coefficients.join(', ')}]
              </div>
            </div>

            <div className="control-group" style={{ marginBottom: 0 }}>
              <div className="control-label">
                <span>{isVi ? '8 HỆ SỐ MIỀN NTT ĐẦU TIÊN' : 'FIRST 8 NTT-DOMAIN PRODUCT COEFFICIENTS'}</span>
                <span className="control-val">ZETA = 17</span>
              </div>
              <div className="hex-field">
                [{nttResult.nttProductFirst8.join(', ')}]
              </div>
            </div>
          </div>
        </div>

        {/* Right: Lattice Security Bit-Strength Comparator (Core-SVP / Grover / Shor) */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              {isVi
                ? 'ĐỘ BỀN LƯỢNG TỬ (CORE-SVP / GROVER / SHOR)'
                : 'SECURITY BIT-STRENGTH (CORE-SVP / GROVER / SHOR)'}
            </h3>
            <span className="spec-pill prussian">BKZ + SHOR + GROVER</span>
          </div>
          <div className="table-wrap scroll-contain">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>ALGORITHM</th>
                  <th>CAT</th>
                  <th>CLASSICAL</th>
                  <th>Q-SVP / GROVER</th>
                  <th>SHOR CRQC</th>
                </tr>
              </thead>
              <tbody className="mono">
                {SECURITY_BIT_STRENGTH_LIST.map((p) => (
                  <tr key={p.algorithmId}>
                    <td style={{ fontWeight: 700 }}>{p.algorithmId}</td>
                    <td>{p.nistCategory > 0 ? `L${p.nistCategory}` : '--'}</td>
                    <td>{p.classicalBits}b</td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: p.quantumCoreSvpOrGroverBits >= 107 ? '#046c4e' : '#b91c1c'
                      }}
                    >
                      {p.quantumCoreSvpOrGroverBits}b
                    </td>
                    <td>
                      <span className={`severity-badge ${p.shorBroken ? 'CRITICAL' : 'COMPLIANT'}`}>
                        {p.shorBroken ? `${p.shorLogicalQubitsRequired} QUBITS` : 'IMMUNE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NttLatticeLabPanel;
