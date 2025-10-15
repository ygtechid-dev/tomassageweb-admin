import React, { useState, useEffect } from 'react';
import { Icon } from '@iconify/react/dist/iconify.js';
import axios from 'axios';
import { Modal, Button, Form, Alert, InputGroup } from 'react-bootstrap';
import 'bootstrap/dist/css/bootstrap.min.css';

const MitraList = () => {
    const [mitras, setMitras] = useState([]);
    const [filteredMitras, setFilteredMitras] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    
    // Form states
    const [currentMitra, setCurrentMitra] = useState({
        nama_lengkap: '',
        jenis_kelamin: '',
        nomor_wa: '',
        alamat: '',
        url_foto_skck: '',
        url_foto_ktp: '',
        foto_profil: '',
        password: '',
        radius: 5000,
        status: 'active',
        preferences: {
            gender: ['Pria', 'Wanita']
        }
    });

    // File states
    const [fileSkck, setFileSkck] = useState(null);
    const [fileKtp, setFileKtp] = useState(null);
    const [fotoProfil, setFotoProfil] = useState(null);
    
    // File preview states
    const [fileSkckPreview, setFileSkckPreview] = useState(null);
    const [fileKtpPreview, setFileKtpPreview] = useState(null);
    const [fotoProfilPreview, setFotoProfilPreview] = useState(null);

    // Base URL for API
    const API_BASE_URL = 'https://ygtechapidev.my.id/api';
    // Upload service URL
    const UPLOAD_URL = 'https://ygtechdev.my.id/upload';

    // Handle file selection with preview
    const handleFileSelect = (e, setFile, setPreview) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            const objectUrl = URL.createObjectURL(selectedFile);
            setPreview(objectUrl);
        }
    };

    // Upload file to server
    const uploadFile = async (file) => {
        if (!file) return null;
        
        const formData = new FormData();
        formData.append("photo", file);
        
        try {
            console.log(`Uploading file...`);
            const response = await axios.post(UPLOAD_URL, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            console.log(`Upload result:`, response.data);
            
            // Check different possible response formats
            const fileUrl = response.data.fileUrl || response.data.url || response.data.photo_url;
            
            if (!fileUrl) {
                console.error('No file URL in response:', response.data);
                throw new Error('Server did not return a file URL');
            }
            
            return fileUrl;
        } catch (err) {
            console.error(`Error uploading file:`, err.response || err);
            throw new Error(`Failed to upload file: ${err.response?.data?.message || err.message}`);
        }
    };

    // Fetch mitras
    const fetchMitras = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/mitra`);
            setMitras(response.data.data);
            setFilteredMitras(response.data.data);
            setLoading(false);
        } catch (err) {
            console.error('Error fetching mitras:', err);
            setError('Gagal memuat daftar mitra');
            setLoading(false);
        }
    };

    // Search mitras
    const handleSearch = (e) => {
        const value = e.target.value.toLowerCase();
        setSearchTerm(value);
        
        if (!value.trim()) {
            setFilteredMitras(mitras);
            return;
        }
        
        const filtered = mitras.filter(
            mitra => 
                mitra.nama_lengkap.toLowerCase().includes(value) || 
                mitra.nomor_wa.toLowerCase().includes(value) ||
                mitra.alamat.toLowerCase().includes(value) ||
                mitra.id.toString().includes(value)
        );
        
        setFilteredMitras(filtered);
    };

    // Reset search
    const resetSearch = () => {
        setSearchTerm('');
        setFilteredMitras(mitras);
    };

    // Initial fetch
    useEffect(() => {
        fetchMitras();
    }, []);

    // Reset form and messages
    const resetForm = () => {
        setCurrentMitra({
            nama_lengkap: '',
            jenis_kelamin: '',
            nomor_wa: '',
            alamat: '',
            url_foto_skck: '',
            url_foto_ktp: '',
            foto_profil: '',
            password: '',
            radius: 5000,
            status: 'active',
            preferences: {
                gender: ['Pria', 'Wanita']
            }
        });
        setFileSkck(null);
        setFileKtp(null);
        setFotoProfil(null);
        setFileSkckPreview(null);
        setFileKtpPreview(null);
        setFotoProfilPreview(null);
        setError(null);
        setSuccessMessage(null);
    };

    // Add Mitra
    const handleAddMitra = async (e) => {
        e.preventDefault();
        setError(null);
        
        try {
            // Validate required files
            if (!fileSkck || !fileKtp || !fotoProfil) {
                setError('Semua file (SKCK, KTP, dan Foto Profil) wajib diunggah');
                return;
            }
            
            // Upload files with specific field names
            let skckUrl, ktpUrl, profilUrl;
            
            try {
                // Upload files one by one for better error handling
                skckUrl = await uploadFile(fileSkck);
                console.log('SKCK URL:', skckUrl);
                
                ktpUrl = await uploadFile(fileKtp);
                console.log('KTP URL:', ktpUrl);
                
                profilUrl = await uploadFile(fotoProfil);
                console.log('Profil URL:', profilUrl);
            } catch (uploadErr) {
                setError(uploadErr.message);
                return;
            }

            // Prepare mitra data
            const mitraData = {
                ...currentMitra,
                url_foto_skck: skckUrl,
                url_foto_ktp: ktpUrl,
                foto_profil: profilUrl
            };

            console.log('Sending mitra data:', mitraData);

            // Send registration request
            const response = await axios.post(`${API_BASE_URL}/mitra/register`, mitraData);
            
            if (response.data.success) {
                fetchMitras();
                setShowAddModal(false);
                setSuccessMessage('Mitra berhasil ditambahkan');
                resetForm();
            } else {
                setError(response.data.message || 'Gagal menambahkan mitra');
            }
        } catch (err) {
            console.error('Error adding mitra:', err);
            setError(err.response?.data?.message || 'Gagal menambahkan mitra');
        }
    };

    // Edit Mitra
    const handleEditMitra = async (e) => {
        e.preventDefault();
        setError(null);
        
        try {
            let skckUrl = currentMitra.url_foto_skck;
            let ktpUrl = currentMitra.url_foto_ktp;
            let profilUrl = currentMitra.foto_profil;
            
            // Upload new files if selected
            try {
                if (fileSkck) {
                    skckUrl = await uploadFile(fileSkck);
                    console.log('New SKCK URL:', skckUrl);
                }
                
                if (fileKtp) {
                    ktpUrl = await uploadFile(fileKtp);
                    console.log('New KTP URL:', ktpUrl);
                }
                
                if (fotoProfil) {
                    profilUrl = await uploadFile(fotoProfil);
                    console.log('New Profil URL:', profilUrl);
                }
            } catch (uploadErr) {
                setError(uploadErr.message);
                return;
            }

            // Prepare mitra data
            const mitraData = {
                ...currentMitra,
                url_foto_skck: skckUrl,
                url_foto_ktp: ktpUrl,
                foto_profil: profilUrl
            };

            // Remove password if not changed
            if (!mitraData.password) {
                delete mitraData.password;
            }

            console.log('Sending updated mitra data:', mitraData);

            // Send update request
            const response = await axios.put(`${API_BASE_URL}/mitra/${currentMitra.id}`, mitraData);
            
            if (response.data.success) {
                fetchMitras();
                setShowEditModal(false);
                setSuccessMessage('Mitra berhasil diperbarui');
                resetForm();
            } else {
                setError(response.data.message || 'Gagal memperbarui mitra');
            }
        } catch (err) {
            console.error('Error editing mitra:', err);
            setError(err.response?.data?.message || 'Gagal memperbarui mitra');
        }
    };

    // Delete Mitra
    const handleDeleteMitra = async () => {
        try {
            const response = await axios.delete(`${API_BASE_URL}/mitra/${currentMitra.id}`);
            
            if (response.data.success) {
                fetchMitras();
                setShowDeleteModal(false);
                setSuccessMessage('Mitra berhasil dihapus');
                resetForm();
            } else {
                setError(response.data.message || 'Gagal menghapus mitra');
            }
        } catch (err) {
            console.error('Error deleting mitra:', err);
            setError(err.response?.data?.message || 'Gagal menghapus mitra');
        }
    };
    
    // Activate Mitra Status
    const handleActivateMitra = async (mitraId) => {
        try {
            const response = await axios.patch(`${API_BASE_URL}/mitra/${mitraId}/status`, {
                status: 'active'
            });
            
            if (response.data.success) {
                fetchMitras();
                setSuccessMessage('Status mitra berhasil diaktifkan');
            } else {
                setError(response.data.message || 'Gagal mengaktifkan status mitra');
            }
        } catch (err) {
            console.error('Error activating mitra:', err);
            setError(err.response?.data?.message || 'Gagal mengaktifkan status mitra');
        }
    };

    // Deactivate Mitra Status
    const handleDeactivateMitra = async (mitraId) => {
        try {
            const response = await axios.patch(`${API_BASE_URL}/mitra/${mitraId}/status`, {
                status: 'nonactive'
            });
            
            if (response.data.success) {
                fetchMitras();
                setSuccessMessage('Status mitra berhasil dinonaktifkan');
            } else {
                setError(response.data.message || 'Gagal menonaktifkan status mitra');
            }
        } catch (err) {
            console.error('Error deactivating mitra:', err);
            setError(err.response?.data?.message || 'Gagal menonaktifkan status mitra');
        }
    };

    // Render loading
    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center vh-100">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid p-4">
            {/* Success Message */}
            {successMessage && (
                <Alert 
                    variant="success" 
                    onClose={() => setSuccessMessage(null)} 
                    dismissible
                >
                    {successMessage}
                </Alert>
            )}

            {/* Error Message */}
            {error && (
                <Alert 
                    variant="danger" 
                    onClose={() => setError(null)} 
                    dismissible
                >
                    {error}
                </Alert>
            )}

            <div className="card shadow-sm">
                <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                    <h4 className="mb-0">
                        <Icon icon="mdi:account-group" className="me-2" />
                        Daftar Mitra
                    </h4>
                    <Button 
                        variant="light" 
                        onClick={() => {
                            resetForm();
                            setShowAddModal(true);
                        }}
                    >
                        <Icon icon="mdi:plus" className="me-1" />
                        Tambah Mitra
                    </Button>
                </div>
                
                <div className="card-body">
                    {/* Search Box */}
                    <div className="row mb-3">
                        <div className="col-md-6">
                            <InputGroup>
                                <Form.Control
                                    placeholder="Cari mitra berdasarkan nama, nomor WA, alamat atau ID..."
                                    value={searchTerm}
                                    onChange={handleSearch}
                                />
                                {searchTerm && (
                                    <Button 
                                        variant="outline-secondary" 
                                        onClick={resetSearch}
                                    >
                                        <Icon icon="mdi:close" />
                                    </Button>
                                )}
                                <Button variant="outline-primary">
                                    <Icon icon="mdi:magnify" />
                                </Button>
                            </InputGroup>
                        </div>
                        <div className="col-md-6 text-end">
                            {filteredMitras.length < mitras.length && (
                                <span className="text-muted">
                                    Menampilkan {filteredMitras.length} dari {mitras.length} mitra
                                </span>
                            )}
                        </div>
                    </div>
                    
                    <div className="table-responsive">
                        <table className="table table-striped table-hover mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Nama Lengkap</th>
                                    <th>Asal PB</th>
                                    <th>Jenis Kelamin</th>
                                    <th>Nomor WA</th>
                                    <th>Status</th>
                                    <th>Tanggal Dibuat</th>

                                    <th className="text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMitras.length > 0 ? (
                                    filteredMitras.map((mitra) => (
                                        <tr key={mitra.id}>
                                            <td>{mitra.id}</td>
                                            <td>{mitra.nama_lengkap}</td>
                                            <td>{mitra.asal_pb}</td>

                                            <td>{mitra.jenis_kelamin}</td>
                                            <td>{mitra.nomor_wa}</td>
                                            <td>
                                                <span 
                                                    className={`badge ${mitra.status === 'active' ? 'bg-success' : 'bg-warning'}`}
                                                >
                                                    {mitra.status}
                                                </span>
                                            </td>
                                            <td>
                                                {new Date(mitra.created_at).toLocaleDateString('id-ID', {
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric'
                                                })}
                                            </td>
                                            <td className="text-center">
                                                <div className="btn-group" role="group">
                                                    {/* Activate button - only shown for nonactive mitras */}
                                                    {mitra.status === 'nonactive' && (
                                                        <Button 
                                                            variant="success" 
                                                            size="sm"
                                                            className="me-1"
                                                            onClick={() => handleActivateMitra(mitra.id)}
                                                            title="Aktifkan Mitra"
                                                        >
                                                            <Icon icon="mdi:check-circle" />
                                                        </Button>
                                                    )}
                                                    
                                                    {/* Deactivate button - only shown for active mitras */}
                                                    {mitra.status === 'active' && (
                                                        <Button 
                                                            variant="warning" 
                                                            size="sm"
                                                            className="me-1"
                                                            onClick={() => handleDeactivateMitra(mitra.id)}
                                                            title="Nonaktifkan Mitra"
                                                        >
                                                            <Icon icon="mdi:block-helper" />
                                                        </Button>
                                                    )}
                                                    
                                                    <Button 
                                                        variant="info" 
                                                        size="sm" 
                                                        className="me-1"
                                                        onClick={() => {
                                                            setCurrentMitra(mitra);
                                                            setShowDetailModal(true);
                                                        }}
                                                    >
                                                        <Icon icon="mdi:eye" />
                                                    </Button>
                                                    <Button 
                                                        variant="warning" 
                                                        size="sm" 
                                                        className="me-1"
                                                        onClick={() => {
                                                            setCurrentMitra({...mitra, password: ''});
                                                            setShowEditModal(true);
                                                        }}
                                                    >
                                                        <Icon icon="mdi:pencil" />
                                                    </Button>
                                                    <Button 
                                                        variant="danger" 
                                                        size="sm"
                                                        onClick={() => {
                                                            setCurrentMitra(mitra);
                                                            setShowDeleteModal(true);
                                                        }}
                                                    >
                                                        <Icon icon="mdi:delete" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="text-center">
                                            {searchTerm ? (
                                                <>
                                                    <Icon icon="mdi:file-search-outline" className="me-2" size="24" />
                                                    Tidak ada mitra yang cocok dengan pencarian
                                                </>
                                            ) : (
                                                'Tidak ada data mitra'
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add Mitra Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Tambah Mitra Baru</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleAddMitra}>
                        <div className="row">
                            <div className="col-md-6">
                                <Form.Group className="mb-3">
                                    <Form.Label>Nama Lengkap</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.nama_lengkap}
                                        onChange={(e) => setCurrentMitra({...currentMitra, nama_lengkap: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Jenis Kelamin</Form.Label>
                                    <Form.Select 
                                        value={currentMitra.jenis_kelamin}
                                        onChange={(e) => setCurrentMitra({...currentMitra, jenis_kelamin: e.target.value})}
                                        required
                                    >
                                        <option value="">Pilih Jenis Kelamin</option>
                                        <option value="Laki-laki">Laki-laki</option>
                                        <option value="Perempuan">Perempuan</option>
                                    </Form.Select>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nomor WA</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.nomor_wa}
                                        onChange={(e) => setCurrentMitra({...currentMitra, nomor_wa: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Alamat</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.alamat}
                                        onChange={(e) => setCurrentMitra({...currentMitra, alamat: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Password</Form.Label>
                                    <Form.Control 
                                        type="password" 
                                        value={currentMitra.password}
                                        onChange={(e) => setCurrentMitra({...currentMitra, password: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Radius Layanan (meter)</Form.Label>
                                    <Form.Control 
                                        type="number" 
                                        value={currentMitra.radius}
                                        onChange={(e) => setCurrentMitra({...currentMitra, radius: parseInt(e.target.value)})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={currentMitra.status}
                                        onChange={(e) => setCurrentMitra({...currentMitra, status: e.target.value})}
                                        required
                                    >
                                        <option value="active">Active</option>
                                        <option value="nonactive">Nonactive</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group className="mb-3">
                                    <Form.Label>Foto Profil</Form.Label>
                                    <Form.Control 
                                        type="file" 
                                        onChange={(e) => handleFileSelect(e, setFotoProfil, setFotoProfilPreview)}
                                        required 
                                        accept="image/*"
                                    />
                                    {fotoProfilPreview && (
                                        <div className="mt-2">
                                            <img 
                                                src={fotoProfilPreview} 
                                                alt="Foto Profil Preview" 
                                                className="img-thumbnail" 
                                                style={{maxHeight: '150px'}} 
                                            />
                                        </div>
                                    )}
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Foto KTP</Form.Label>
                                    <Form.Control 
                                        type="file" 
                                        onChange={(e) => handleFileSelect(e, setFileKtp, setFileKtpPreview)}
                                        required 
                                        accept="image/*"
                                    />
                                    {fileKtpPreview && (
                                        <div className="mt-2">
                                            <img 
                                                src={fileKtpPreview} 
                                                alt="Foto KTP Preview" 
                                                className="img-thumbnail" 
                                                style={{maxHeight: '150px'}} 
                                            />
                                        </div>
                                    )}
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Foto SKCK</Form.Label>
                                    <Form.Control 
                                        type="file" 
                                        onChange={(e) => handleFileSelect(e, setFileSkck, setFileSkckPreview)}
                                        required 
                                        accept="image/*"
                                    />
                                    {fileSkckPreview && (
                                        <div className="mt-2">
                                            <img 
                                                src={fileSkckPreview} 
                                                alt="Foto SKCK Preview" 
                                                className="img-thumbnail" 
                                                style={{maxHeight: '150px'}} 
                                            />
                                        </div>
                                    )}
                                </Form.Group>
                            </div>
                        </div>
                        <Button variant="primary" type="submit">
                            Tambah Mitra
                        </Button>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Detail Mitra Modal */}
            <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Detail Mitra</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="row">
                        <div className="col-md-4">
                            <h5>Foto Profil</h5>
                            {currentMitra.foto_profil ? (
                                <img 
                                    src={currentMitra.foto_profil} 
                                    alt="Foto Profil" 
                                    className="img-fluid rounded mb-3" 
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                    }}
                                />
                            ) : (
                                <p>Tidak ada foto profil</p>
                            )}
                            
                            <h5>Foto KTP</h5>
                            {currentMitra.url_foto_ktp ? (
                                <img 
                                    src={currentMitra.url_foto_ktp} 
                                    alt="Foto KTP" 
                                    className="img-fluid rounded mb-3" 
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                    }}
                                />
                            ) : (
                                <p>Tidak ada foto KTP</p>
                            )}
                            
                            <h5>Foto SKCK</h5>
                            {currentMitra.url_foto_skck ? (
                                <img 
                                    src={currentMitra.url_foto_skck} 
                                    alt="Foto SKCK" 
                                    className="img-fluid rounded" 
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                    }}
                                />
                            ) : (
                                <p>Tidak ada foto SKCK</p>
                            )}
                        </div>
                        <div className="col-md-8">
                            <table className="table">
                                <tbody>
                                    <tr>
                                        <th>ID</th>
                                        <td>{currentMitra.id}</td>
                                    </tr>
                                    <tr>
                                        <th>Nama Lengkap</th>
                                        <td>{currentMitra.nama_lengkap}</td>
                                    </tr>
                                    <tr>
                                        <th>Jenis Kelamin</th>
                                        <td>{currentMitra.jenis_kelamin}</td>
                                    </tr>
                                    <tr>
                                        <th>Nomor WA</th>
                                        <td>{currentMitra.nomor_wa}</td>
                                    </tr>
                                    <tr>
                                        <th>Alamat</th>
                                        <td>{currentMitra.alamat}</td>
                                    </tr>
                                    <tr>
                                        <th>Status</th>
                                        <td>
                                            <span 
                                                className={`badge ${currentMitra.status === 'active' ? 'bg-success' : 'bg-warning'}`}
                                            >
                                                {currentMitra.status}
                                            </span>
                                            {currentMitra.status === 'nonactive' && (
                                                <Button 
                                                    variant="success" 
                                                    size="sm"
                                                    className="ms-2"
                                                    onClick={() => {
                                                        handleActivateMitra(currentMitra.id);
                                                        setShowDetailModal(false);
                                                    }}
                                                >
                                                    Aktifkan
                                                </Button>
                                            )}
                                            {currentMitra.status === 'active' && (
                                                <Button 
                                                    variant="warning" 
                                                    size="sm"
                                                    className="ms-2"
                                                    onClick={() => {
                                                        handleDeactivateMitra(currentMitra.id);
                                                        setShowDetailModal(false);
                                                    }}
                                                >
                                                    Nonaktifkan
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th>Radius Layanan</th>
                                        <td>{currentMitra.radius} meter</td>
                                    </tr>
                                    <tr>
                                        <th>Tanggal Bergabung</th>
                                        <td>
                                            {currentMitra.created_at ? new Date(currentMitra.created_at).toLocaleString('id-ID', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            }) : 'N/A'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th>Preferensi Gender</th>
                                        <td>{currentMitra.preferences?.gender?.join(', ') || 'Tidak diset'}</td>
                                    </tr>
                                    <tr>
                                        <th>Lokasi</th>
                                        <td>
                                            {currentMitra.latitude && currentMitra.longitude ? 
                                                `Latitude: ${currentMitra.latitude}, Longitude: ${currentMitra.longitude}` :
                                                'Lokasi belum diset'
                                            }
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button 
                        variant="warning" 
                        onClick={() => {
                            setCurrentMitra({...currentMitra, password: ''});
                            setShowDetailModal(false);
                            setShowEditModal(true);
                        }}
                    >
                        <Icon icon="mdi:pencil" className="me-1" />
                        Edit Mitra
                    </Button>
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowDetailModal(false)}
                    >
                        Tutup
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Mitra Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Edit Mitra</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleEditMitra}>
                        <div className="row">
                            <div className="col-md-6">
                                <Form.Group className="mb-3">
                                    <Form.Label>Nama Lengkap</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.nama_lengkap}
                                        onChange={(e) => setCurrentMitra({...currentMitra, nama_lengkap: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Jenis Kelamin</Form.Label>
                                    <Form.Select 
                                        value={currentMitra.jenis_kelamin}
                                        onChange={(e) => setCurrentMitra({...currentMitra, jenis_kelamin: e.target.value})}
                                        required
                                    >
                                        <option value="">Pilih Jenis Kelamin</option>
                                        <option value="Laki-laki">Laki-laki</option>
                                        <option value="Perempuan">Perempuan</option>
                                    </Form.Select>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nomor WA</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.nomor_wa}
                                        onChange={(e) => setCurrentMitra({...currentMitra, nomor_wa: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Alamat</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={currentMitra.alamat}
                                        onChange={(e) => setCurrentMitra({...currentMitra, alamat: e.target.value})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Password (Kosongkan jika tidak diubah)</Form.Label>
                                    <Form.Control 
                                        type="password" 
                                        value={currentMitra.password || ''}
                                        onChange={(e) => setCurrentMitra({...currentMitra, password: e.target.value})}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Radius Layanan (meter)</Form.Label>
                                    <Form.Control 
                                        type="number" 
                                        value={currentMitra.radius}
                                        onChange={(e) => setCurrentMitra({...currentMitra, radius: parseInt(e.target.value)})}
                                        required 
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={currentMitra.status}
                                        onChange={(e) => setCurrentMitra({...currentMitra, status: e.target.value})}
                                        required
                                    >
                                        <option value="active">Active</option>
                                        <option value="nonactive">Nonactive</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group className="mb-3">
                                    <Form.Label>Foto Profil</Form.Label>
                                    <Form.Control 
                                        type="file" 
                                        onChange={(e) => handleFileSelect(e, setFotoProfil, setFotoProfilPreview)}
                                        accept="image/*"
                                    />
                                    {fotoProfilPreview ? (
                                        <div className="mt-2">
                                            <img 
                                                src={fotoProfilPreview} 
                                                alt="Foto Profil Preview" 
                                                className="img-thumbnail" 
                                                style={{maxHeight: '150px'}} 
                                            />
                                        </div>
                                    ) : currentMitra.foto_profil ? (
                                        <div className="mt-2">
                                        <img 
                                            src={currentMitra.foto_profil} 
                                            alt="Foto Profil" 
                                            className="img-thumbnail" 
                                            style={{maxHeight: '150px'}} 
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                            }}
                                        />
                                    </div>
                                ) : null}
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Foto KTP</Form.Label>
                                <Form.Control 
                                    type="file" 
                                    onChange={(e) => handleFileSelect(e, setFileKtp, setFileKtpPreview)}
                                    accept="image/*"
                                />
                                {fileKtpPreview ? (
                                    <div className="mt-2">
                                        <img 
                                            src={fileKtpPreview} 
                                            alt="Foto KTP Preview" 
                                            className="img-thumbnail" 
                                            style={{maxHeight: '150px'}} 
                                        />
                                    </div>
                                ) : currentMitra.url_foto_ktp ? (
                                    <div className="mt-2">
                                        <img 
                                            src={currentMitra.url_foto_ktp} 
                                            alt="Foto KTP" 
                                            className="img-thumbnail" 
                                            style={{maxHeight: '150px'}} 
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                            }}
                                        />
                                    </div>
                                ) : null}
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Foto SKCK</Form.Label>
                                <Form.Control 
                                    type="file" 
                                    onChange={(e) => handleFileSelect(e, setFileSkck, setFileSkckPreview)}
                                    accept="image/*"
                                />
                                {fileSkckPreview ? (
                                    <div className="mt-2">
                                        <img 
                                            src={fileSkckPreview} 
                                            alt="Foto SKCK Preview" 
                                            className="img-thumbnail" 
                                            style={{maxHeight: '150px'}} 
                                        />
                                    </div>
                                ) : currentMitra.url_foto_skck ? (
                                    <div className="mt-2">
                                        <img 
                                            src={currentMitra.url_foto_skck} 
                                            alt="Foto SKCK" 
                                            className="img-thumbnail" 
                                            style={{maxHeight: '150px'}} 
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = "https://via.placeholder.com/150?text=No+Image";
                                            }}
                                        />
                                    </div>
                                ) : null}
                            </Form.Group>
                        </div>
                    </div>
                    <div className="d-flex justify-content-between">
                        <Button variant="primary" type="submit">
                            <Icon icon="mdi:content-save" className="me-1" />
                            Simpan Perubahan
                        </Button>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Batal
                        </Button>
                    </div>
                </Form>
            </Modal.Body>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
            <Modal.Header closeButton>
                <Modal.Title>Konfirmasi Hapus</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>Apakah Anda yakin ingin menghapus mitra <strong>{currentMitra.nama_lengkap}</strong>?</p>
                <p className="text-danger">
                    <Icon icon="mdi:alert" className="me-1" />
                    Tindakan ini tidak dapat dibatalkan!
                </p>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                    Batal
                </Button>
                <Button variant="danger" onClick={handleDeleteMitra}>
                    <Icon icon="mdi:delete" className="me-1" />
                    Hapus
                </Button>
            </Modal.Footer>
        </Modal>
    </div>
);
};

export default MitraList;