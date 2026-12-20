export const downloadBookingInvoice = (booking) => {
  if (!booking) return;

  const totalAmount = Number(booking.totalAmount || 0);
  const paidAmount =
    booking.paidAmount !== undefined
      ? Number(booking.paidAmount)
      : booking.paymentPlan === 'half'
        ? totalAmount * 0.5
        : booking.paymentMethod === 'pay-later'
          ? 0
          : totalAmount;
  const dueAmount = Math.max(totalAmount - paidAmount, 0);

  const invoiceHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Explorify Invoice #${booking.id}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 32px; max-width: 720px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
          .brand { font-size: 24px; font-weight: 800; color: #2563eb; margin: 0; }
          .muted { color: #64748b; font-size: 13px; margin: 4px 0 0; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #e0f2fe; color: #0369a1; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 14px; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; }
          .box h4 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 14px; }
          th, td { padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
          th { background: #f1f5f9; font-size: 12px; text-transform: uppercase; color: #475569; }
          .text-right { text-align: right; }
          .totals { margin-top: 20px; margin-left: auto; width: 260px; font-size: 14px; }
          .totals .row { display: flex; justify-content: space-between; padding: 6px 0; }
          .totals .grand { font-size: 17px; font-weight: 800; border-top: 2px solid #cbd5e1; padding-top: 10px; margin-top: 6px; }
          .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="brand">Explorify</h1>
            <p class="muted">Hotel Suites, Hostel Pods & Boutique Stays</p>
          </div>
          <div style="text-align: right;">
            <span class="badge">${booking.status || 'Confirmed'}</span>
            <p class="muted" style="margin-top: 8px;">Invoice: <strong>#${booking.id}</strong></p>
            <p class="muted">Date: ${new Date().toLocaleDateString('en-US')}</p>
          </div>
        </div>

        <div class="grid">
          <div class="box">
            <h4>Guest Details</h4>
            <div><strong>${booking.guestName || 'Guest'}</strong></div>
            <div class="muted">${booking.guestEmail || ''}</div>
            ${booking.guestPhone ? `<div class="muted">${booking.guestPhone}</div>` : ''}
          </div>
          <div class="box">
            <h4>Payment Details</h4>
            <div>Method: <strong style="text-transform: capitalize;">${(booking.paymentMethod || 'Online').replace('-', ' ')}</strong></div>
            <div>Plan: <strong style="text-transform: capitalize;">${booking.paymentPlan || 'Full'}</strong></div>
            ${booking.transactionId ? `<div class="muted">Txn ID: ${booking.transactionId}</div>` : ''}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Stay Description</th>
              <th>Check-in</th>
              <th>Check-out</th>
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>${booking.roomTitle || 'Explorify Stay'}</strong>
                <div class="muted">
                  Adults: ${booking.adults ?? booking.guests ?? 1}
                  ${booking.children ? ` • Children: ${booking.children}` : ''}
                  ${booking.pets ? ` • Pets: ${booking.pets}` : ''}
                </div>
              </td>
              <td>${booking.checkIn || '-'}</td>
              <td>${booking.checkOut || '-'}</td>
              <td class="text-right"><strong>$${totalAmount.toFixed(2)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div class="totals">
          <div class="row"><span>Total Amount</span><span>$${totalAmount.toFixed(2)}</span></div>
          <div class="row"><span>Paid Now</span><span style="color: #16a34a;">$${paidAmount.toFixed(2)}</span></div>
          <div class="row grand"><span>Due at Check-in</span><span>$${dueAmount.toFixed(2)}</span></div>
        </div>

        <div class="footer">
          Thank you for booking with Explorify! For support, contact support@explorify.stay.
        </div>

        <script>
          window.onload = function () {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  const printWindow = window.open('', '_blank', 'width=820,height=700');
  if (!printWindow) {
    alert('Please allow pop-ups in your browser to download the invoice.');
    return;
  }
  printWindow.document.open();
  printWindow.document.write(invoiceHtml);
  printWindow.document.close();
};
