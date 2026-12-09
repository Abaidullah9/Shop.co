import Modal from './Modal';

interface SizeChartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SizeChartModal = ({ isOpen, onClose }: SizeChartModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Size Guide" maxWidth="600px">
      <p style={{ color: '#4b5563', marginBottom: '20px' }}>
        Use this chart to find your correct size. Measurements are in inches.
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              <th style={{ padding: '12px', borderBottom: '2px solid #e5e7eb', fontWeight: 600 }}>Size</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #e5e7eb', fontWeight: 600 }}>Chest</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #e5e7eb', fontWeight: 600 }}>Waist</th>
              <th style={{ padding: '12px', borderBottom: '2px solid #e5e7eb', fontWeight: 600 }}>Hips</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Small (S)', '34 - 36', '28 - 30', '35 - 37'],
              ['Medium (M)', '38 - 40', '32 - 34', '39 - 41'],
              ['Large (L)', '42 - 44', '36 - 38', '43 - 45'],
              ['X-Large (XL)', '46 - 48', '40 - 42', '47 - 49'],
              ['XX-Large (XXL)', '50 - 52', '44 - 46', '51 - 53'],
            ].map(([size, chest, waist, hips]) => (
              <tr key={size}>
                <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>{size}</td>
                <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>{chest}</td>
                <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>{waist}</td>
                <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>{hips}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
        <h3 style={{ margin: '0 0 8px', fontWeight: 700, fontSize: '1rem' }}>How to measure</h3>
        <ul style={{ margin: 0, paddingLeft: '20px', color: '#4b5563', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <li>
            <strong>Chest:</strong> Measure under arms around the fullest part of the chest.
          </li>
          <li>
            <strong>Waist:</strong> Measure around natural waist with a measuring tape.
          </li>
          <li>
            <strong>Hips:</strong> Measure around the fullest part of the hips.
          </li>
        </ul>
      </div>

      <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
};

export default SizeChartModal;
