const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const k8s = require('@kubernetes/client-node');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const app = express();
app.use(cors());
app.use(bodyParser.json());

const kc = new k8s.KubeConfig();
kc.loadFromDefault();
const k8sApi = kc.makeApiClient(k8s.CoreV1Api);
const k8sAppsApi = kc.makeApiClient(k8s.AppsV1Api);
const k8sCustomApi = kc.makeApiClient(k8s.CustomObjectsApi);

const CHART_PATH = '../helm/store-platform/charts/woocommerce';

// Helper to get store status
async function getStoreStatus(namespace) {
    try {
        const res = await k8sAppsApi.listNamespacedDeployment({ namespace });
        const deploymentList = res.body || res;
        
        if (!deploymentList || !deploymentList.items) return 'Failed';
        
        const deployments = deploymentList.items;
        if (deployments.length === 0) return 'Provisioning';
        
        const allReady = deployments.every(d => {
            const status = d.status || {};
            return status.readyReplicas === status.replicas && status.replicas > 0;
        });
        return allReady ? 'Ready' : 'Provisioning';
    } catch (e) {
        return 'Failed';
    }
}

// List stores
app.get('/api/stores', async (req, res) => {
    try {
        const response = await k8sApi.listNamespace();
        // The Kubernetes client-node in recent versions might return the object directly
        // or wrapped in a 'body' property depending on the specific method or configuration.
        // Based on the logs, 'response' is the V1NamespaceList object itself.
        const namespaceList = response.body || response;
        
        if (!namespaceList || !namespaceList.items) {
            console.error('Unexpected K8s API response structure:', response);
            return res.status(500).json({ error: 'Failed to retrieve namespaces from Kubernetes' });
        }

        const storeNamespaces = namespaceList.items.filter(ns => ns.metadata.labels && ns.metadata.labels['managed-by'] === 'store-platform');
        
        const stores = await Promise.all(storeNamespaces.map(async (ns) => {
            const name = ns.metadata.name;
            const status = await getStoreStatus(name);
            return {
                id: name,
                name: name,
                status: status,
                url: `http://${name}.store.local`, // Simplified for now
                createdAt: ns.metadata.creationTimestamp
            };
        }));
        
        res.json(stores);
    } catch (err) {
        console.error('Error in GET /api/stores:', err);
        res.status(500).json({ error: err.message });
    }
});

// Create store
app.post('/api/stores', async (req, res) => {
    const { name, engine } = req.body; // engine: 'woocommerce' or 'medusa'
    if (!name || !engine) return res.status(400).json({ error: 'Missing name or engine' });
    
    const namespace = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    
    try {
        // 1. Create Namespace
        await k8sApi.createNamespace({
            body: {
                metadata: {
                    name: namespace,
                    labels: { 'managed-by': 'store-platform' }
                }
            }
        });
        
        // 2. Install Helm Chart
        // In a real prod environment, we might use a Helm library or a Job.
        // For this assessment, we'll use exec to run helm commands.
        const helmCmd = `helm upgrade --install ${namespace} ${CHART_PATH} --namespace ${namespace} --set ingress.host=${namespace}.store.local`;
        exec(helmCmd, (error, stdout, stderr) => {
            if (error) {
                console.error(`Helm error: ${error}`);
            }
            console.log(`Helm stdout: ${stdout}`);
        });
        
        res.status(201).json({ message: 'Provisioning started', id: namespace });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete store
app.delete('/api/stores/:id', async (req, res) => {
    const namespace = req.params.id;
    try {
        // 1. Uninstall Helm release
        try {
            await execPromise(`helm uninstall ${namespace} --namespace ${namespace}`);
        } catch (e) {
            console.error(`Helm uninstall error: ${e}`);
        }
        
        // 2. Delete Namespace
        await k8sApi.deleteNamespace({ name: namespace });
        
        res.json({ message: 'Store deletion started' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
