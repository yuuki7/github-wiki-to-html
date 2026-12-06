import NotFoundView from "../../components/NotFoundView";

// The not-found page for every path under the catch-all: the
// page component calls notFound() for a path the route table
// does not serve, and the layout's shell frames this view.
export default function NotFound() {
  return <NotFoundView />;
}
