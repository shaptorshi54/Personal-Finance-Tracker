import React, { useState, useEffect } from 'react'
import { Edit, Delete, X, Snowflake, Flame, CheckCircle2, AlertCircle, PlusCircle, CreditCard, PiggyBank } from 'lucide-react';

type DebtType = {
  _id: string,
  name: string,
  totalAmount: number,
  interestRate: number,
  minimumPayment: number,
}


const Debts = () => {
  const [isEditable, setIsEditable] = useState<string | null>(null)
  const [isPayable, setIsPayable] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [records, setRecords] = useState<DebtType[]>([]);
  const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
  const [strategy, setStrategy] = useState(`snowball`);
  const [formData, setFormData] = useState({
    name: "",
    totalAmount: "",
    interestRate: "",
    minimumPayment: ""
  })
  const [payment, setPayment] = useState('');
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name == `interestRate` && Number(value) > 100) {
      alert(`Interest cannot exceed 100%`)
      return;
    }

    setFormData({ ...formData, [name]: value })
  }
  const handleEditToggle = (record: DebtType) => {
    setIsEditable(record._id);

    setFormData({
      name: record.name,
      totalAmount: String(record.totalAmount),
      interestRate: String(record.interestRate),
      minimumPayment: String(record.minimumPayment)
    })
  }
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const token = localStorage.getItem(`loginToken`);
      if (!isEditable) return;
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/debts/${isEditable}`, {
        method: `PUT`,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: formData.name,
          interestRate: Number(formData.interestRate),
          totalAmount: Number(formData.totalAmount),
          minimumPayment: Number(formData.minimumPayment)
        })
      })

      const updatedDebt = await response.json()
      setRecords(prev => prev.map(debt => debt._id === isEditable ? updatedDebt : debt))

      setIsEditable(null);

    } catch (error) {
      console.log({ message: error })
    }
  }
  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem(`loginToken`);

      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/debts/${id}`, {
        method: `DELETE`,
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (response.ok) {
        setRecords(prev => prev.filter(record => record._id !== id))
      }
    } catch (error) {
      console.log(error);
    }
  }
  const handleCancel = () => {
    setFormData({
      name: "",
      totalAmount: "",
      interestRate: "",
      minimumPayment: ""
    })
    setIsEditable(null);
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem(`loginToken`);
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/debts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name,
          totalAmount: Number(formData.totalAmount),
          interestRate: Number(formData.interestRate),
          minimumPayment: Number(formData.minimumPayment)
        })
      })
      const data = await response.json();
      if (!response.ok) {
        alert(data.message || 'An error occurred while adding debt');
        return;
      }
      setRecords(prev => [...prev, data]);

      setShowModal(false);
      setFormData({
        name: "",
        totalAmount: "",
        interestRate: "",
        minimumPayment: ""
      })

    } catch (error) {
      console.log({ message: error })
    }
  }
  const payDebt = async () => {
    if (!selectedDebtId) return;
    try {
      const token = localStorage.getItem(`loginToken`)
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/debts/${selectedDebtId}`, {
        method: `PATCH`,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ amount: Number(payment) })
      })
      const updatedDebt = await response.json();

      if (updatedDebt.message) {
        setRecords(prev => prev.filter(debt => debt._id !== selectedDebtId));
      } else {
        setRecords(prev => prev.map(debt => debt._id === selectedDebtId ? updatedDebt : debt));
      }
      setPayment('');
      setIsPayable(false);
      setSelectedDebtId(null)

    } catch (error) {
      console.log({ message: error })
    }

  }
  useEffect(() => {
    if (isPayable) {
      setPayment('')
    }
  }, [isPayable])

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const token = localStorage.getItem('loginToken');
        const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/debts`, {
          method: `GET`,
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
        const data = await response.json();
        if (Array.isArray(data)) {
          setRecords(data);
        }
      } catch (error) {
        console.log({ message: error });
      }
    }
    fetchRecords()
  }, [])

  const sortedDebts = [...records].sort((a, b) => {
    if (strategy === `snowball`) {
      return a.totalAmount - b.totalAmount
    }
    if (strategy === `avalanche`) {
      return b.interestRate - a.interestRate
    }
    return 0;
  })
  const filteredDebts = sortedDebts.filter(d => d.totalAmount > 0)
  return (
    <div className='p-4 max-w-6xl mx-auto'>
      <div className='flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4'>
        <div>
          <h1 className='text-3xl font-bold samurai-font text-gray-900'>Debt Manager</h1>
          <p className="text-gray-500 cascadia mt-1">Conquer your debts with strategy and precision</p>
        </div>
        <button className='bg-blue-600 text-white px-5 py-2.5 rounded-full hover:bg-blue-700 hover:shadow-lg transition flex items-center gap-2 font-medium' onClick={() => setShowModal(true)}>
          <PlusCircle size={20} /> Add New Debt
        </button>
      </div>

      {filteredDebts.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold mb-4 samurai-font">Choose Your Strategy</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div 
              onClick={() => setStrategy('snowball')}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all duration-300 ${strategy === 'snowball' ? 'border-blue-500 bg-blue-50/50 shadow-md' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-full ${strategy === 'snowball' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  <Snowflake size={24} />
                </div>
                <h3 className={`text-lg font-bold ${strategy === 'snowball' ? 'text-blue-700' : 'text-gray-700'}`}>Debt Snowball</h3>
              </div>
              <p className="text-sm text-gray-600 cascadia ml-11">Smallest Balance First. Focuses on quick wins to build motivation by clearing small debts quickly.</p>
            </div>
            
            <div 
              onClick={() => setStrategy('avalanche')}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all duration-300 ${strategy === 'avalanche' ? 'border-red-500 bg-red-50/50 shadow-md' : 'border-gray-200 hover:border-red-300 hover:bg-gray-50'}`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-full ${strategy === 'avalanche' ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  <Flame size={24} />
                </div>
                <h3 className={`text-lg font-bold ${strategy === 'avalanche' ? 'text-red-700' : 'text-gray-700'}`}>Debt Avalanche</h3>
              </div>
              <p className="text-sm text-gray-600 cascadia ml-11">Highest Interest First. Mathematically optimal strategy that saves you the most money over time.</p>
            </div>
          </div>
        </div>
      )}

      {filteredDebts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-300 mt-8">
          <PiggyBank size={64} className="text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">No Debts Found!</h3>
          <p className="text-gray-500 text-center max-w-md mb-6 cascadia">You are currently debt-free. Add a debt if you have one, or enjoy your financial freedom!</p>
          <button className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-full hover:bg-blue-700 transition shadow-md font-medium" onClick={() => setShowModal(true)}>
            <PlusCircle size={20} /> Add Debt
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Priority Debt Hero Card */}
          <div>
            <h2 className="text-xl font-bold mb-4 samurai-font flex items-center gap-2 text-gray-800">
               <AlertCircle className="text-blue-500" /> Target Priority
            </h2>
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 md:p-8 rounded-3xl shadow-2xl relative overflow-hidden group">
               {/* Decorative background circle */}
               <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl group-hover:bg-blue-500/30 transition-all duration-700"></div>
               
               <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                  <div className="flex-1">
                    <div className="inline-block bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3">Pay This First</div>
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">{filteredDebts[0].name}</h2>
                    <div className="flex flex-wrap gap-8">
                       <div>
                          <p className="text-slate-400 text-sm mb-1">Interest Rate</p>
                          <p className="text-2xl font-semibold text-red-400">{filteredDebts[0].interestRate}%</p>
                       </div>
                       <div>
                          <p className="text-slate-400 text-sm mb-1">Minimum Payment</p>
                          <p className="text-2xl font-semibold">₹{filteredDebts[0].minimumPayment.toLocaleString()}</p>
                       </div>
                    </div>
                  </div>
                  
                  <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700 backdrop-blur-sm min-w-[280px]">
                     <p className="text-slate-400 text-sm text-center mb-1">Remaining Balance</p>
                     <p className="text-4xl font-bold text-center text-white mb-6">₹{filteredDebts[0].totalAmount.toLocaleString()}</p>
                     <div className="flex gap-2">
                        <button className="flex-1 bg-blue-500 text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-400 transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer" onClick={() => {
                          setSelectedDebtId(filteredDebts[0]._id)
                          setIsPayable(true)
                        }}>
                          <CreditCard size={18} /> Pay Now
                        </button>
                        <button className="p-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition text-white border border-slate-600 cursor-pointer" onClick={() => handleEditToggle(filteredDebts[0])}><Edit size={20}/></button>
                        <button className="p-3 bg-slate-700 rounded-xl hover:bg-red-500/80 hover:border-red-500 transition text-white border border-slate-600 cursor-pointer" onClick={() => handleDelete(filteredDebts[0]._id)}><Delete size={20}/></button>
                     </div>
                  </div>
               </div>
            </div>
          </div>

          {/* Other Debts */}
          {filteredDebts.length > 1 && (
            <div>
              <h2 className="text-xl font-bold mb-4 samurai-font text-gray-800 flex items-center gap-2">
                <CheckCircle2 className="text-gray-400" /> Next in Line
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredDebts.slice(1).map((record) => (
                  <div key={record._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 hover:shadow-xl hover:border-blue-300 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="text-lg font-bold text-gray-800 line-clamp-1" title={record.name}>{record.name}</h3>
                        <div className="flex gap-1">
                            <button className="text-gray-400 hover:text-blue-500 transition p-1 cursor-pointer" onClick={() => handleEditToggle(record)}><Edit size={16} /></button>
                            <button className="text-gray-400 hover:text-red-500 transition p-1 cursor-pointer" onClick={() => handleDelete(record._id)}><Delete size={16} /></button>
                        </div>
                      </div>
                      
                      <div className="space-y-3 mb-6">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Balance</span>
                            <span className="font-bold text-gray-900 text-lg">₹{record.totalAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded-lg">
                            <span className="text-gray-500">Interest</span>
                            <span className="font-semibold text-red-500">{record.interestRate}%</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Minimum</span>
                            <span className="font-medium text-gray-700">₹{record.minimumPayment.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button className="w-full bg-gray-50 text-gray-700 border border-gray-200 font-medium py-2 rounded-xl hover:bg-gray-100 hover:text-blue-600 hover:border-blue-200 transition cursor-pointer" onClick={() => {
                      setSelectedDebtId(record._id)
                      setIsPayable(true)
                    }}>Make a Payment</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className='fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center'>
          <div className='bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl transform transition-all'>
            <div className='flex justify-between items-center mb-6'>
              <h2 className='text-2xl font-bold samurai-font text-gray-900'>Add New Debt</h2>
              <button onClick={() => setShowModal(false)} className='text-gray-400 hover:text-gray-600 transition cursor-pointer'><X size={24}/></button>
            </div>
            <div className='cascadia'>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Debt Name</label>
                  <input
                    className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                    type="text"
                    placeholder='e.g Credit Card, Car Loan'
                    name='name'
                    onChange={handleChange}
                    value={formData.name}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount (₹)</label>
                  <input
                    className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                    type="number"
                    placeholder='0'
                    name='totalAmount'
                    onChange={handleChange}
                    value={formData.totalAmount}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Interest Rate (%)</label>
                    <input
                      className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                      type="number"
                      placeholder='0'
                      name='interestRate'
                      min={0}
                      max={100}
                      step="0.01"
                      onChange={handleChange}
                      value={formData.interestRate}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Min. Payment (₹)</label>
                    <input
                      className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                      type="number"
                      placeholder='0'
                      name='minimumPayment'
                      onChange={handleChange}
                      value={formData.minimumPayment}
                      required
                    />
                  </div>
                </div>
                
                <div className='flex justify-end gap-3 mt-8 pt-4 border-t'>
                  <button className='cursor-pointer px-5 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition' type="button" onClick={() => setShowModal(false)}>Cancel</button>
                  <button className='px-5 py-2.5 rounded-xl text-white bg-blue-600 font-medium cursor-pointer hover:bg-blue-700 shadow-md shadow-blue-500/20 transition' type='submit'>Add Debt</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {isPayable && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm'>
          <div className='absolute inset-0' onClick={() => setIsPayable(false)}></div>
          <div className='relative bg-white p-6 rounded-2xl w-full max-w-sm shadow-2xl'>
            <div className='flex items-center justify-between mb-6'>
              <h2 className='text-xl font-bold samurai-font text-gray-900'>Make a Payment</h2>
              <button className='text-gray-400 hover:text-gray-600 transition cursor-pointer' onClick={() => setIsPayable(false)}><X size={24} /></button>
            </div>
            <div className='flex flex-col gap-4'>
              <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount (₹)</label>
                 <input className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-lg' type="number" placeholder='0' value={payment} onChange={(e) => setPayment((e.target.value))} autoFocus />
              </div>
              <button className='w-full bg-blue-600 rounded-xl py-3 text-white font-medium hover:bg-blue-700 cursor-pointer shadow-md shadow-blue-500/20 transition' onClick={payDebt}>Confirm Payment</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditable && (
        <div className='fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 cascadia'>
          <div className='bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl'>
            <div className='flex justify-between items-center mb-6'>
              <h2 className='text-2xl font-bold samurai-font text-gray-900'>Edit Debt</h2>
              <button onClick={handleCancel} className='text-gray-400 hover:text-gray-600 transition cursor-pointer'><X size={24}/></button>
            </div>
            <div className='cascadia'>
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Debt Name</label>
                  <input
                    className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                    type="text"
                    placeholder='Debt Name'
                    name='name'
                    onChange={handleChange}
                    value={formData.name}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount (₹)</label>
                  <input
                    className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                    type="number"
                    placeholder='Total Debt ₹'
                    name='totalAmount'
                    onChange={handleChange}
                    value={formData.totalAmount}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Interest Rate (%)</label>
                    <input
                      className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                      type="number"
                      placeholder='Interest Rate'
                      name='interestRate'
                      onChange={handleChange}
                      value={formData.interestRate}
                      min={0}
                      max={100}
                      step="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Min. Payment (₹)</label>
                    <input
                      className='w-full border border-gray-300 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition'
                      type="number"
                      placeholder='Minimum Payment ₹'
                      name='minimumPayment'
                      onChange={handleChange}
                      value={formData.minimumPayment}
                      required
                    />
                  </div>
                </div>
                <div className='flex justify-end gap-3 mt-8 pt-4 border-t'>
                  <button className='cursor-pointer px-5 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition' type="button" onClick={handleCancel}>Cancel</button>
                  <button className='px-5 py-2.5 rounded-xl text-white bg-blue-600 font-medium cursor-pointer hover:bg-blue-700 shadow-md shadow-blue-500/20 transition' type='submit'>Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Debts
