import { PageHeader } from '../components/PageHeader';
import { getPageMeta } from '../config/navigation';

export function ImportPage() {
  const meta = getPageMeta('/import');
  return (
    <>
      <PageHeader kicker={meta.kicker} title={meta.title} lead={meta.lead} />
      <div className="panel import-panel">
        <div className="import-drop" role="group" aria-label="Spreadsheet upload">
          <i className="bi bi-file-earmark-spreadsheet" aria-hidden />
          <h3>Regional Ground Staff data.xlsx</h3>
          <p>
            Super administrators can load the official spreadsheet once the import API is open. Name,
            CNIC, designation, region, and venue map into the staff register.
          </p>
          <button type="button" className="btn btn-pcb" disabled>
            Upload spreadsheet
          </button>
        </div>
      </div>
    </>
  );
}
