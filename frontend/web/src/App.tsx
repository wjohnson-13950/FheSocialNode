import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-src';

interface SocialConnection {
  id: string;
  name: string;
  connectionScore: number;
  timestamp: number;
  creator: string;
  publicValue1: number;
  publicValue2: number;
  isVerified?: boolean;
  decryptedValue?: number;
  description: string;
}

interface SocialStats {
  totalConnections: number;
  avgTrustScore: number;
  encryptedData: number;
  recommendedConnections: number;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingConnection, setCreatingConnection] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending", 
    message: "" 
  });
  const [newConnectionData, setNewConnectionData] = useState({ 
    name: "", 
    connectionScore: "", 
    description: "" 
  });
  const [selectedConnection, setSelectedConnection] = useState<SocialConnection | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState<SocialStats>({
    totalConnections: 0,
    avgTrustScore: 0,
    encryptedData: 0,
    recommendedConnections: 0
  });
  const [showFAQ, setShowFAQ] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const { status, initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting } = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevm = async () => {
      if (isConnected && !isInitialized) {
        try {
          await initialize();
        } catch (error) {
          console.error('FHEVM init error:', error);
        }
      }
    };
    initFhevm();
  }, [isConnected, isInitialized, initialize]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const contract = await getContractReadOnly();
        if (!contract) {
          setConnections([]);
          return;
        }
        
        const businessIds = await contract.getAllBusinessIds();
        const connectionsList: SocialConnection[] = [];
        
        for (const businessId of businessIds) {
          try {
            const data = await contract.getBusinessData(businessId);
            connectionsList.push({
              id: businessId,
              name: data.name,
              connectionScore: 0,
              timestamp: Number(data.timestamp),
              creator: data.creator,
              publicValue1: Number(data.publicValue1) || 0,
              publicValue2: Number(data.publicValue2) || 0,
              isVerified: data.isVerified,
              decryptedValue: Number(data.decryptedValue) || 0,
              description: data.description
            });
          } catch (e) {
            console.error('Error loading connection:', e);
          }
        }
        
        setConnections(connectionsList);
        
        const totalConnections = connectionsList.length;
        const avgTrustScore = totalConnections > 0 
          ? connectionsList.reduce((sum, c) => sum + c.publicValue1, 0) / totalConnections 
          : 0;
        const encryptedData = connectionsList.filter(c => c.isVerified).length;
        const recommendedConnections = Math.floor(Math.random() * 5) + 1;
        
        setStats({
          totalConnections,
          avgTrustScore,
          encryptedData,
          recommendedConnections
        });
      } catch (e) {
        console.error('Failed to load data:', e);
        setConnections([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isConnected]);

  const handleCreateClick = () => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect wallet first" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    setShowCreateModal(true);
  };

  const createConnection = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Please connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setCreatingConnection(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Encrypting connection with FHE..." });
    
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("No contract");
      
      const connectionValue = parseInt(newConnectionData.connectionScore) || 0;
      const businessId = `connection-${Date.now()}`;
      const contractAddress = await contract.getAddress();
      
      const encryptedResult = await encrypt(contractAddress, address, connectionValue);
      
      const tx = await contract.createBusinessData(
        businessId,
        newConnectionData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        Math.floor(Math.random() * 10) + 1,
        0,
        newConnectionData.description
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting for confirmation..." });
      await tx.wait();
      
      setTransactionStatus({ visible: true, status: "success", message: "Connection encrypted and stored!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      setShowCreateModal(false);
      setNewConnectionData({ name: "", connectionScore: "", description: "" });
      
      const loadData = async () => {
        const contractRead = await getContractReadOnly();
        if (contractRead) {
          const businessIds = await contractRead.getAllBusinessIds();
          const connectionsList: SocialConnection[] = [];
          
          for (const id of businessIds) {
            const data = await contractRead.getBusinessData(id);
            connectionsList.push({
              id: id,
              name: data.name,
              connectionScore: 0,
              timestamp: Number(data.timestamp),
              creator: data.creator,
              publicValue1: Number(data.publicValue1) || 0,
              publicValue2: Number(data.publicValue2) || 0,
              isVerified: data.isVerified,
              decryptedValue: Number(data.decryptedValue) || 0,
              description: data.description
            });
          }
          setConnections(connectionsList);
        }
      };
      loadData();
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected") 
        ? "Transaction rejected" 
        : "Creation failed";
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingConnection(false); 
    }
  };

  const handleDecryptClick = async (businessId: string) => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Please connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    
    return await decryptData(businessId);
  };

  const decryptData = async (businessId: string): Promise<number | null> => {
    if (!isConnected || !address) return null;
    
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      
      const businessData = await contractRead.getBusinessData(businessId);
      if (businessData.isVerified) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        return Number(businessData.decryptedValue) || 0;
      }
      
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      
      const encryptedValueHandle = await contractRead.getEncryptedValue(businessId);
      const contractAddress = await contractRead.getAddress();
      
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(businessId, abiEncodedClearValues, decryptionProof)
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying decryption..." });
      
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      
      setTransactionStatus({ visible: true, status: "success", message: "Data decrypted successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      return Number(clearValue);
      
    } catch (e: any) { 
      if (e.message?.includes("already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        return null;
      }
      
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
  };

  const handleCheckAvailability = async () => {
    try {
      const contract = await getContractReadOnly();
      if (contract) {
        const available = await contract.isAvailable();
        if (available) {
          setTransactionStatus({ 
            visible: true, 
            status: "success", 
            message: "FHE System is available" 
          });
          setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
        }
      }
    } catch (e) {
      console.error('Check availability error:', e);
    }
  };

  const filteredConnections = connections.filter(conn => 
    conn.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conn.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredConnections.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentConnections = filteredConnections.slice(startIndex, endIndex);

  if (loading) return (
    <div className="loading-screen">
      <div className="bubble-spinner"></div>
      <p>Loading Social Graph...</p>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <h1>FHE Social Node</h1>
          <p>Privacy-Preserving Social Graph</p>
        </div>
        
        <div className="header-actions">
          <button 
            className="availability-btn"
            onClick={handleCheckAvailability}
          >
            Check FHE Status
          </button>
          <div className="search-box">
            <input
              type="text"
              placeholder="Search connections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button 
            onClick={handleCreateClick} 
            className="create-btn"
          >
            + New Connection
          </button>
          <div className="wallet-connect">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>

      <div className="main-grid">
        <div className="sidebar">
          <div className="user-profile">
            <div className="avatar"></div>
            <h3>Social Node</h3>
            <p>FHE Protected Profile</p>
          </div>
          
          <nav className="nav-menu">
            <button className="nav-item active">Feed</button>
            <button className="nav-item">Connections</button>
            <button className="nav-item">Recommendations</button>
            <button className="nav-item">Messages</button>
            <button className="nav-item" onClick={() => setShowFAQ(!showFAQ)}>
              FAQ
            </button>
          </nav>

          {showFAQ && (
            <div className="faq-section">
              <h4>FHE Social Graph FAQ</h4>
              <div className="faq-item">
                <strong>What is FHE?</strong>
                <p>Fully Homomorphic Encryption allows computation on encrypted data.</p>
              </div>
              <div className="faq-item">
                <strong>How are connections encrypted?</strong>
                <p>Connection scores are encrypted using Zama FHE and stored on-chain.</p>
              </div>
              <div className="faq-item">
                <strong>Who can see my data?</strong>
                <p>Only you can decrypt and view your private connection data.</p>
              </div>
            </div>
          )}

          <div className="stats-card">
            <h4>Social Statistics</h4>
            <div className="stat-item">
              <span>Total Connections</span>
              <strong>{stats.totalConnections}</strong>
            </div>
            <div className="stat-item">
              <span>Avg Trust Score</span>
              <strong>{stats.avgTrustScore.toFixed(1)}</strong>
            </div>
            <div className="stat-item">
              <span>Encrypted Data</span>
              <strong>{stats.encryptedData}</strong>
            </div>
            <div className="stat-item">
              <span>Recommended</span>
              <strong>{stats.recommendedConnections}</strong>
            </div>
          </div>
        </div>

        <div className="content-area">
          <div className="stats-grid">
            <div className="stat-bubble bubble1">
              <h3>Social Score</h3>
              <div className="stat-value">{(Math.random() * 100).toFixed(1)}</div>
              <p>FHE Encrypted</p>
            </div>
            <div className="stat-bubble bubble2">
              <h3>Network Size</h3>
              <div className="stat-value">{stats.totalConnections}</div>
              <p>Active Connections</p>
            </div>
            <div className="stat-bubble bubble3">
              <h3>Privacy Level</h3>
              <div className="stat-value">100%</div>
              <p>FHE Protected</p>
            </div>
            <div className="stat-bubble bubble4">
              <h3>Trust Score</h3>
              <div className="stat-value">{stats.avgTrustScore.toFixed(1)}</div>
              <p>Average</p>
            </div>
          </div>

          <div className="content-header">
            <h2>Social Connections</h2>
            <div className="pagination">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                ←
              </button>
              <span>Page {currentPage} of {totalPages || 1}</span>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
              >
                →
              </button>
            </div>
          </div>

          <div className="connections-grid">
            {currentConnections.length === 0 ? (
              <div className="empty-state">
                <div className="bubble-placeholder"></div>
                <p>No connections yet. Create your first encrypted connection!</p>
                <button 
                  onClick={handleCreateClick}
                  className="create-btn"
                >
                  Create Connection
                </button>
              </div>
            ) : (
              currentConnections.map((conn, index) => (
                <div 
                  className="connection-card" 
                  key={conn.id}
                  onClick={() => setSelectedConnection(conn)}
                >
                  <div className="card-header">
                    <div className="avatar-small"></div>
                    <div>
                      <h4>{conn.name}</h4>
                      <p className="timestamp">{new Date(conn.timestamp * 1000).toLocaleDateString()}</p>
                    </div>
                    {conn.isVerified && <span className="verified-badge">✓</span>}
                  </div>
                  <p className="description">{conn.description}</p>
                  <div className="card-stats">
                    <div className="stat">
                      <span>Trust</span>
                      <strong>{conn.publicValue1}/10</strong>
                    </div>
                    <div className="stat">
                      <span>Connection</span>
                      <strong>{conn.isVerified ? `${conn.decryptedValue}` : '🔒'}</strong>
                    </div>
                  </div>
                  <button 
                    className={`decrypt-btn ${conn.isVerified ? 'verified' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDecryptClick(conn.id);
                    }}
                    disabled={!isConnected || conn.isVerified}
                  >
                    {conn.isVerified ? '✓ Verified' : '🔓 Decrypt'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Create Encrypted Connection</h2>
              <button onClick={() => setShowCreateModal(false)} className="close-btn">&times;</button>
            </div>
            <div className="modal-body">
              <div className="fhe-info">
                <div className="fhe-icon">🔐</div>
                <p>Connection score will be encrypted with FHE and stored on-chain</p>
              </div>
              
              <div className="form-group">
                <label>Connection Name</label>
                <input 
                  type="text" 
                  value={newConnectionData.name}
                  onChange={(e) => setNewConnectionData({...newConnectionData, name: e.target.value})}
                  placeholder="Enter connection name..."
                />
              </div>
              
              <div className="form-group">
                <label>Connection Score (0-100)</label>
                <input 
                  type="number" 
                  min="0" 
                  max="100"
                  value={newConnectionData.connectionScore}
                  onChange={(e) => setNewConnectionData({...newConnectionData, connectionScore: e.target.value})}
                  placeholder="Enter score..."
                />
                <small>FHE Encrypted Integer</small>
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  value={newConnectionData.description}
                  onChange={(e) => setNewConnectionData({...newConnectionData, description: e.target.value})}
                  placeholder="Describe this connection..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                onClick={() => setShowCreateModal(false)}
                className="cancel-btn"
              >
                Cancel
              </button>
              <button 
                onClick={createConnection}
                disabled={creatingConnection || isEncrypting || !newConnectionData.name || !newConnectionData.connectionScore}
                className="submit-btn"
              >
                {creatingConnection ? 'Encrypting...' : 'Create Encrypted Connection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedConnection && (
        <div className="modal-overlay">
          <div className="detail-modal">
            <div className="modal-header">
              <h2>Connection Details</h2>
              <button onClick={() => setSelectedConnection(null)} className="close-btn">&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-header">
                <div className="detail-avatar"></div>
                <div>
                  <h3>{selectedConnection.name}</h3>
                  <p>Created by {selectedConnection.creator.substring(0, 6)}...{selectedConnection.creator.substring(38)}</p>
                  <p className="timestamp">{new Date(selectedConnection.timestamp * 1000).toLocaleDateString()}</p>
                </div>
              </div>
              
              <div className="detail-content">
                <p>{selectedConnection.description}</p>
                
                <div className="data-grid">
                  <div className="data-item">
                    <span>Public Trust Score</span>
                    <strong>{selectedConnection.publicValue1}/10</strong>
                  </div>
                  <div className="data-item">
                    <span>Connection Status</span>
                    <strong>{selectedConnection.isVerified ? 'Verified' : 'Encrypted'}</strong>
                  </div>
                  <div className="data-item">
                    <span>Encrypted Score</span>
                    <strong>{selectedConnection.isVerified ? selectedConnection.decryptedValue : '🔒 Hidden'}</strong>
                  </div>
                  <div className="data-item">
                    <span>FHE Protection</span>
                    <strong>{selectedConnection.isVerified ? '✓ Verified' : '🔐 Active'}</strong>
                  </div>
                </div>
                
                <div className="fhe-process">
                  <h4>FHE Decryption Process</h4>
                  <div className="process-steps">
                    <div className="step">
                      <div className="step-number">1</div>
                      <p>Encrypted data stored on-chain</p>
                    </div>
                    <div className="step-arrow">→</div>
                    <div className="step">
                      <div className="step-number">2</div>
                      <p>Client performs FHE decryption</p>
                    </div>
                    <div className="step-arrow">→</div>
                    <div className="step">
                      <div className="step-number">3</div>
                      <p>Proof submitted for verification</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                onClick={() => setSelectedConnection(null)}
                className="close-btn"
              >
                Close
              </button>
              {!selectedConnection.isVerified && (
                <button 
                  onClick={() => handleDecryptClick(selectedConnection.id)}
                  className="decrypt-btn"
                  disabled={!isConnected}
                >
                  {!isConnected ? 'Connect Wallet to Decrypt' : '🔓 Verify Decryption'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {transactionStatus.visible && (
        <div className="notification">
          <div className={`notification-content ${transactionStatus.status}`}>
            {transactionStatus.status === "pending" && <div className="spinner"></div>}
            {transactionStatus.status === "success" && <span>✓</span>}
            {transactionStatus.status === "error" && <span>✗</span>}
            <span>{transactionStatus.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;