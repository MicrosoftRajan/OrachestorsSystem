import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, ExternalLink, Loader2, Store, Clock, Database, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [stores, setStores] = useState([]);
  const [newStoreName, setNewStoreName] = useState('');
  const [engine, setEngine] = useState('woocommerce');
  const [loading, setLoading] = useState(false);

  const fetchStores = async () => {
    try {
      const response = await axios.get(`${API_BASE}/stores`);
      setStores(response.data);
    } catch (error) {
      console.error('Error fetching stores:', error);
    }
  };

  useEffect(() => {
    fetchStores();
    const interval = setInterval(fetchStores, 5000);
    return () => clearInterval(interval);
  }, []);

  const createStore = async (e) => {
    e.preventDefault();
    if (!newStoreName) return;
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/stores`, { name: newStoreName, engine });
      setNewStoreName('');
      fetchStores();
    } catch (error) {
      alert('Failed to create store: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteStore = async (id) => {
    if (!window.confirm('Are you sure you want to delete this store?')) return;
    try {
      await axios.delete(`${API_BASE}/stores/${id}`);
      fetchStores();
    } catch (error) {
      alert('Failed to delete store: ' + error.message);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Ready':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            READY
          </span>
        );
      case 'Failed':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
            <AlertCircle className="w-3.5 h-3.5" />
            FAILED
          </span>
        );
      case 'Provisioning':
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            PENDING
          </span>
        );
    }
  };

  const getEngineBadge = (engine) => {
    const isWoo = engine.toLowerCase().includes('woocommerce');
    return (
      <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
        isWoo ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-blue-100 text-blue-700 border border-blue-200'
      }`}>
        <Database className="w-3.5 h-3.5" />
        {isWoo ? 'WooCommerce' : 'MedusaJS'}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <header className="flex justify-between items-center mb-8 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Store className="w-8 h-8 text-white" />
              </div>
              Store Orchestrator
            </h1>
            <p className="text-gray-500 mt-1 ml-14">Multi-tenant Kubernetes E-commerce Platform</p>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-gray-400 uppercase tracking-wider">Cluster Status</div>
            <div className="flex items-center gap-2 text-green-600 font-bold justify-end">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              Healthy
            </div>
          </div>
        </header>

        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-600" />
            Provision New Instance
          </h2>
          <form onSubmit={createStore} className="flex gap-4">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Unique Store Name (e.g. apple-store)"
                className="w-full border border-gray-200 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                value={newStoreName}
                onChange={(e) => setNewStoreName(e.target.value)}
                disabled={loading}
              />
            </div>
            <select
              className="border border-gray-200 rounded-lg px-4 py-3 bg-gray-50 font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              disabled={loading}
            >
              <option value="woocommerce">WooCommerce (WP + MariaDB)</option>
              <option value="medusa">MedusaJS (PostgreSQL)</option>
            </select>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 disabled:bg-blue-300 transition-all shadow-md active:transform active:scale-95"
              disabled={loading || !newStoreName}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
              Deploy Store
            </button>
          </form>
        </section>

        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800">Active Deployments</h2>
            <div className="text-sm text-gray-500 font-medium bg-white px-3 py-1 rounded-full border border-gray-100 shadow-sm">
              Total: {stores.length}
            </div>
          </div>
          
          <div className="grid gap-4">
            {stores.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
                <HelpCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg font-medium">No active stores found</p>
                <p className="text-gray-400 text-sm">Use the form above to deploy your first e-commerce instance</p>
              </div>
            ) : (
              <div className="overflow-hidden bg-white rounded-xl shadow-sm border border-gray-100">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Store Name</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Engine</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stores.map((store) => (
                      <tr key={store.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-900">{store.name}</div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
                            <Clock className="w-3 h-3" />
                            {new Date(store.createdAt).toLocaleString()}
                            {store.duration && <span className="bg-gray-100 px-1.5 py-0.5 rounded ml-1 text-[10px] font-bold">⏱️ {store.duration}s</span>}
                          </div>
                          {store.status === 'Ready' && (
                            <a 
                              href={store.url} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-xs font-semibold flex items-center gap-1 mt-2 transition-colors group"
                            >
                              {store.url} <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </a>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {getEngineBadge(store.engine)}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(store.status)}
                          {store.error && (
                            <div className="text-red-500 text-[10px] mt-1.5 max-w-[200px] leading-tight font-medium uppercase truncate hover:whitespace-normal" title={store.error}>
                              ⚠️ {store.error}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => deleteStore(store.id)}
                            className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Terminate Deployment"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
