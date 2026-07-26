import React from 'react';
import { X } from 'lucide-react';

interface SizeChartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SizeChartModal: React.FC<SizeChartModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }} onClick={onClose}>
      <div className="modal-content" style={{
        backgroundColor: '#fff',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }} onClick={e => e.stopPropagation()}>
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Size Guide</h2>
          <button onClick={onClose} style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            color: '#6b7280'
          }}>
            <X size={24} />
          </button>
        </div>
        
        <div style={{ padding: '24px', overflowY: 'auto' }}>
          <p style={{ color: '#4b5563', marginBottom: '20px' }}>Use this chart to find your correct size. Measurements are in inches.</p>
          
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
                <tr>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>Small (S)</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>34 - 36</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>28 - 30</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>35 - 37</td>
                </tr>
                <tr>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>Medium (M)</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>38 - 40</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>32 - 34</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>39 - 41</td>
                </tr>
                <tr>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>Large (L)</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>42 - 44</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>36 - 38</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>43 - 45</td>
                </tr>
                <tr>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>X-Large (XL)</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>46 - 48</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>40 - 42</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>47 - 49</td>
                </tr>
                <tr>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', fontWeight: 500 }}>XX-Large (XXL)</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>50 - 52</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>44 - 46</td>
                  <td style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', color: '#4b5563' }}>51 - 53</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
            <h4 style={{ margin: '0 0 8px', fontWeight: 700 }}>How to measure</h4>
            <ul style={{ margin: 0, paddingLeft: '20px', color: '#4b5563', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><strong>Chest:</strong> Measure under arms around the fullest part of the chest. Be sure to keep tape level across back and comfortably loose.</li>
              <li><strong>Waist:</strong> Measure around natural waist with a measuring tape.</li>
              <li><strong>Hips:</strong> Measure around the fullest part of the hips.</li>
            </ul>
          </div>
        </div>
        
        <div style={{ padding: '16px 24px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default SizeChartModal;
