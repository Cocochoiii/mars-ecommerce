import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useMutation } from '@apollo/client'
import { UserCircleIcon, MapPinIcon, HeartIcon, KeyIcon, CameraIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'
import { UPDATE_PROFILE_MUTATION, CHANGE_PASSWORD_MUTATION } from '../services/mutations'
import { formatDate, cn } from '../utils/helpers'

type Tab = 'profile' | 'addresses' | 'wishlist' | 'security'

export function ProfilePage() {
  const { user, isAuthenticated, setUser } = useAuthStore()
  const [activeTab, setActiveTab] = useState<Tab>('profile')

  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  })

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [updateProfile, { loading: updatingProfile }] = useMutation(UPDATE_PROFILE_MUTATION, {
    onCompleted: (data) => {
      setUser(data.updateProfile)
      toast.success('Profile updated successfully')
    },
    onError: (error) => toast.error(error.message),
  })

  const [changePassword, { loading: changingPassword }] = useMutation(CHANGE_PASSWORD_MUTATION, {
    onCompleted: () => {
      toast.success('Password changed successfully')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    },
    onError: (error) => toast.error(error.message),
  })

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/profile' }} replace />
  }

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile({ variables: { input: profileForm } })
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    changePassword({
      variables: {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      },
    })
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserCircleIcon },
    { id: 'addresses', label: 'Addresses', icon: MapPinIcon },
    { id: 'wishlist', label: 'Wishlist', icon: HeartIcon },
    { id: 'security', label: 'Security', icon: KeyIcon },
  ]

  return (
    <div className="bg-space-50 min-h-screen py-8">
      <div className="container-custom">
        <h1 className="text-3xl font-display font-bold text-space-900 mb-8">My Account</h1>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6">
              {/* User Info */}
              <div className="text-center mb-6">
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-full bg-gradient-mars flex items-center justify-center text-white text-3xl font-bold mx-auto">
                    {user?.firstName.charAt(0)}{user?.lastName.charAt(0)}
                  </div>
                  <button className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-md hover:bg-space-50">
                    <CameraIcon className="w-4 h-4 text-space-600" />
                  </button>
                </div>
                <h2 className="mt-4 font-semibold text-space-900">{user?.fullName}</h2>
                <p className="text-sm text-space-500">{user?.email}</p>
                <p className="text-xs text-space-400 mt-1">
                  Member since {formatDate(user?.createdAt || '')}
                </p>
              </div>

              {/* Tabs */}
              <nav className="space-y-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as Tab)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition',
                      activeTab === tab.id
                        ? 'bg-mars-50 text-mars-600'
                        : 'text-space-600 hover:bg-space-50'
                    )}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-sm p-6">
              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">Profile Information</h2>
                  <form onSubmit={handleProfileSubmit} className="max-w-lg space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-space-700 mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={profileForm.firstName}
                          onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-space-700 mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={profileForm.lastName}
                          onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                          className="input"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={user?.email}
                        disabled
                        className="input bg-space-50 cursor-not-allowed"
                      />
                      <p className="text-xs text-space-500 mt-1">Email cannot be changed</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="input"
                        placeholder="+1 (555) 000-0000"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={updatingProfile}
                      className="btn-primary"
                    >
                      {updatingProfile ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                </div>
              )}

              {/* Addresses Tab */}
              {activeTab === 'addresses' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-space-900">My Addresses</h2>
                    <button className="btn-primary btn-sm">Add Address</button>
                  </div>

                  {user?.addresses && user.addresses.length > 0 ? (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {user.addresses.map((address) => (
                        <div key={address.id} className="border border-space-200 rounded-lg p-4">
                          <div className="flex items-start justify-between mb-2">
                            <span className={cn(
                              'badge',
                              address.type === 'shipping' ? 'badge-mars' : 'bg-space-100 text-space-700'
                            )}>
                              {address.type}
                            </span>
                            {address.isDefault && (
                              <span className="badge-success">Default</span>
                            )}
                          </div>
                          <p className="text-space-700">
                            {address.street}<br />
                            {address.city}, {address.state} {address.postalCode}<br />
                            {address.country}
                          </p>
                          <div className="flex gap-2 mt-4">
                            <button className="text-sm text-mars-500 hover:text-mars-600">Edit</button>
                            <button className="text-sm text-red-500 hover:text-red-600">Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <MapPinIcon className="w-12 h-12 text-space-300 mx-auto mb-4" />
                      <p className="text-space-500">No addresses saved yet</p>
                    </div>
                  )}
                </div>
              )}

              {/* Wishlist Tab */}
              {activeTab === 'wishlist' && (
                <div>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">My Wishlist</h2>
                  {user?.wishlist && user.wishlist.length > 0 ? (
                    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {/* Wishlist items would go here */}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <HeartIcon className="w-12 h-12 text-space-300 mx-auto mb-4" />
                      <p className="text-space-500 mb-4">Your wishlist is empty</p>
                      <Link to="/products" className="btn-primary">
                        Browse Products
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">Change Password</h2>
                  <form onSubmit={handlePasswordSubmit} className="max-w-lg space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">
                        Current Password
                      </label>
                      <input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                        className="input"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                        className="input"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                        className="input"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={changingPassword}
                      className="btn-primary"
                    >
                      {changingPassword ? 'Changing...' : 'Change Password'}
                    </button>
                  </form>

                  <div className="mt-12 pt-8 border-t border-space-100">
                    <h3 className="text-lg font-semibold text-space-900 mb-4">Danger Zone</h3>
                    <p className="text-space-500 mb-4">
                      Once you delete your account, there is no going back. Please be certain.
                    </p>
                    <button className="btn border-red-500 text-red-500 hover:bg-red-50">
                      Delete Account
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
