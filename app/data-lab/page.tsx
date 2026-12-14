'use client'

import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { useState } from 'react'
import { Upload, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function DataLabPage() {
  const [step, setStep] = useState(1)
  const [algorithmType, setAlgorithmType] = useState<'classification' | 'regression' | 'clustering'>('classification')

  const steps = ['Dữ liệu mẫu', 'Thống kê mẫu', 'Chọn thuật toán demo', 'Kết quả mẫu']

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <main className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold mb-2">Data Lab · Demo</h1>
          <p className="text-muted-foreground mb-8">
            Demo giao diện với số liệu mẫu cố định. Không đọc tệp, xử lý dữ liệu hay huấn luyện model; các lựa chọn không thay đổi kết quả mẫu.
          </p>

          {/* Stepper */}
          <div className="mb-12">
            <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
              {[1, 2, 3, 4].map((s) => (
                <div key={s} className="flex items-center gap-2 flex-shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-colors ${
                      s <= step
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {s}
                  </div>
                  {s < 4 && (
                    <div
                      className={`w-12 h-1 rounded-full flex-shrink-0 transition-colors ${
                        s < step ? 'bg-primary' : 'bg-muted'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Bước {step}: {steps[step - 1]}
            </p>
          </div>

          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="border border-border rounded-lg p-8 bg-card max-w-2xl">
              <h2 className="text-2xl font-bold mb-4">Bước 1: Dữ liệu mẫu</h2>
              <div
                className="border-2 border-dashed border-border rounded-lg p-12 text-center bg-background/50"
              >
                <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">Nhập CSV/Excel chưa khả dụng</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Walkthrough này chỉ sử dụng dữ liệu minh họa cố định.
                </p>
                <Button variant="outline" disabled>Chọn tệp · Chưa khả dụng</Button>
              </div>
              <Button onClick={() => setStep(2)} className="mt-6 w-full">
                Xem dữ liệu mẫu
              </Button>
            </div>
          )}

          {/* Step 2: Statistics */}
          {step === 2 && (
            <div className="border border-border rounded-lg p-8 bg-card max-w-4xl">
              <h2 className="text-2xl font-bold mb-6">Bước 2: Thống kê mẫu (cố định)</h2>
              
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Số dòng</p>
                  <p className="text-2xl font-bold">1,000</p>
                </div>
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Số cột</p>
                  <p className="text-2xl font-bold">12</p>
                </div>
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Dữ liệu thiếu</p>
                  <p className="text-2xl font-bold">2.3%</p>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 border border-border mb-8 space-y-3">
                <h3 className="font-semibold">Xử lý giá trị thiếu</h3>
                <select className="w-full px-3 py-2 rounded-lg bg-background border border-input">
                  <option>Bỏ dòng</option>
                  <option>Điền mean</option>
                  <option>Điền median</option>
                  <option>Điền 0</option>
                </select>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="w-4 h-4" />
                  <span className="text-sm">Chuẩn hoá dữ liệu số (StandardScaler)</span>
                </label>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Quay lại
                </Button>
                <Button onClick={() => setStep(3)} className="flex-1">
                  Tiếp theo
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Algorithm Selection */}
          {step === 3 && (
            <div className="border border-border rounded-lg p-8 bg-card max-w-4xl">
              <h2 className="text-2xl font-bold mb-6">Bước 3: Chọn thuật toán (demo)</h2>
              
              <div className="mb-8">
                <label className="font-semibold block mb-4">Loại bài toán</label>
                <div className="space-y-3">
                  {[
                    { value: 'classification', label: 'Phân loại (Classification)' },
                    { value: 'regression', label: 'Hồi quy (Regression)' },
                    { value: 'clustering', label: 'Phân cụm (Clustering)' },
                  ].map((opt: any) => (
                    <label key={opt.value} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="algorithm"
                        value={opt.value}
                        checked={algorithmType === opt.value}
                        onChange={(e) => setAlgorithmType(e.target.value as any)}
                        className="w-4 h-4"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-4 border border-border mb-8">
                <label className="font-semibold block mb-3">Chọn thuật toán</label>
                <select className="w-full px-3 py-2 rounded-lg bg-background border border-input mb-4">
                  {algorithmType === 'classification' && (
                    <>
                      <option>Logistic Regression</option>
                      <option>Decision Tree</option>
                      <option>Random Forest</option>
                      <option>KNN</option>
                      <option>SVM</option>
                    </>
                  )}
                  {algorithmType === 'regression' && (
                    <>
                      <option>Linear Regression</option>
                      <option>Ridge</option>
                      <option>Lasso</option>
                      <option>Decision Tree Regressor</option>
                    </>
                  )}
                  {algorithmType === 'clustering' && (
                    <>
                      <option>K-Means</option>
                      <option>DBSCAN</option>
                      <option>Agglomerative Clustering</option>
                    </>
                  )}
                </select>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="w-4 h-4" />
                  <span className="text-sm">Chia tập train/test: 80/20</span>
                </label>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Quay lại
                </Button>
                <Button onClick={() => setStep(4)} className="flex-1">
                  Xem kết quả mẫu
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Results */}
          {step === 4 && (
            <div className="border border-border rounded-lg p-8 bg-card max-w-4xl">
              <h2 className="text-2xl font-bold mb-6">Bước 4: Kết quả mẫu · Không phải kết quả huấn luyện</h2>
              
              <div className="grid md:grid-cols-4 gap-4 mb-8">
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Accuracy (mẫu)</p>
                  <p className="text-2xl font-bold">92.5%</p>
                </div>
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Precision (mẫu)</p>
                  <p className="text-2xl font-bold">0.91</p>
                </div>
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">Recall (mẫu)</p>
                  <p className="text-2xl font-bold">0.89</p>
                </div>
                <div className="bg-background/50 rounded-lg p-4 border border-border">
                  <p className="text-sm text-muted-foreground">F1-Score (mẫu)</p>
                  <p className="text-2xl font-bold">0.90</p>
                </div>
              </div>

              <div className="bg-background/50 rounded-lg p-6 border border-border mb-8 h-64 flex items-center justify-center">
                <p className="text-muted-foreground">Biểu đồ chưa khả dụng trong bản demo</p>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="gap-2" disabled>
                  <RefreshCw className="w-4 h-4" />
                  Tải kết quả · Chưa khả dụng
                </Button>
                <Button variant="outline" onClick={() => setStep(3)}>
                  Quay lại demo
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
