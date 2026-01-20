export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Pickup Manager</h1>
        <p className="text-gray-600 mb-8">Sistema de gestión de pickups de Ultimate Frisbee</p>
        <div className="space-x-4">
          <a href="/admin" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
            Admin
          </a>
        </div>
      </div>
    </div>
  )
}
