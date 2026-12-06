import Empty from '../components/Empty';

export default function NotFound() {
  return (
    <div className="container section">
      <Empty title="We couldn't find that page" text="The link may be broken or the page may have moved." to="/" action="Back to home" />
    </div>
  );
}
