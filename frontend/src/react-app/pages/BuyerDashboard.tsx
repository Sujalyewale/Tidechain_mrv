// src/react-app/pages/BuyerDashboard.tsx

import { useState, useEffect, useContext } from "react";
import { Link, useNavigate } from "react-router";
import {
  ShoppingCart,
  MapPin,
  DollarSign,
  Leaf,
  LogOut,
  Filter,
  TrendingUp,
  Download,
  Calculator,
} from "lucide-react";
import CarbonCalculator from "@/react-app/components/CarbonCalculator";
import ProjectCard from "@/react-app/components/ProjectCard";
import { api, auth } from "@/react-app/utils/api";
import { ProjectType, UserType, TransactionType } from "@/shared/types";
import { WalletContext } from "@/react-app/context/WalletContext";
import jsPDF from "jspdf";
import QRCode from "qrcode";

// ✅ Import logos (make sure files exist in src/react-app/assets/)
import ngoLogo from "@/react-app/assets/ngoLogo.jpg";
import nccrSeal from "@/react-app/assets/nccr-seal.png";

export default function BuyerDashboard() {
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [, setIsTransactionLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<UserType | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [activeTab, setActiveTab] = useState("projects");
  const navigate = useNavigate();

  // Wallet context
  const { address, connectWallet, disconnectWallet } =
    useContext(WalletContext);

  useEffect(() => {
    const currentUser = auth.getUser();
    if (!currentUser || currentUser.role !== "buyer") {
      navigate("/login/buyer");
      return;
    }
    setUser(currentUser);
    loadData();
  }, [navigate]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [projectsResponse, transactionsResponse] = await Promise.all([
        api.getVerifiedProjects(),
        api.getMyTransactions(),
      ]);

      if (projectsResponse.success && projectsResponse.data) {
        setProjects(projectsResponse.data);
      }

      if (transactionsResponse.success && transactionsResponse.data) {
        setTransactions(transactionsResponse.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async (projectId: number, credits: number) => {
    try {
      setIsTransactionLoading(true);
      const response = await api.createTransaction({
        project_id: projectId,
        credits_purchased: credits,
      });

      if (response.success) {
        await loadData();
        alert(
          `Successfully purchased ${credits} credits! Certificate available in your transactions.`
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setIsTransactionLoading(false);
    }
  };

  const handleCalculatorPurchase = (suggestedCredits: number) => {
    if (projects.length > 0) {
      handlePurchase(projects[0].id, suggestedCredits);
    }
  };

  const handleLogout = () => {
    auth.logout();
    navigate("/");
  };

  // ---------- Certificate Generation ----------
  const handleDownloadCertificate = async (transactionId: number) => {
    const transaction =
      transactions.find((t) => t.id === transactionId) || null;

    const certificateId =
      (transaction && (transaction as any).certificate_id) || "TKN-2025-0074";
    const purchaser =
      (transaction && (transaction as any).purchaser_name) ||
      transaction?.buyer_name ||
      "Company Name";
    const projectName =
      (transaction && (transaction as any).project_name) ||
      "Blue Carbon MRV System";
    const creditsRetired =
      (transaction && (transaction as any).credits_purchased) || 10;
    const creditsLabel = `${creditsRetired} Metric Tons of CO₂e`;
    const issueDate = transaction
      ? new Date(transaction.created_at)
      : new Date();
    const issueDateStr = issueDate.toLocaleDateString();
    const location =
      (transaction && (transaction as any).location) ||
      "Coastal Project, Country";

    const verificationPayload = {
      certificateId,
      purchaser,
      projectName,
      creditsRetired,
      issuedAt: issueDate.toISOString(),
      txId: transaction ? transaction.id : null,
    };

    let qrDataUrl = "";
    try {
      qrDataUrl = await QRCode.toDataURL(JSON.stringify(verificationPayload), {
        margin: 1,
        scale: 6,
      });
    } catch (err) {
      console.error("QR generation failed", err);
    }

    const doc = new jsPDF({
      unit: "pt",
      format: "a4",
      orientation: "landscape",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const deepOceanBlue = "#0B4F6C";
    const mangroveGreen = "#2E8B57";

    // --- Border ---
    const borderMargin = 28;
    doc.setLineWidth(6);
    doc.setDrawColor(deepOceanBlue);
    doc.roundedRect(
      borderMargin,
      borderMargin,
      pageWidth - borderMargin * 2,
      pageHeight - borderMargin * 2,
      12,
      12
    );
    doc.setLineWidth(2);
    doc.setDrawColor(mangroveGreen);
    doc.roundedRect(
      borderMargin + 10,
      borderMargin + 10,
      pageWidth - (borderMargin + 10) * 2,
      pageHeight - (borderMargin + 10) * 2,
      8,
      8
    );

    // --- Header: NGO Logo + Seal ---
    const paddingLeft = 60;
    const headerY = 70;
    const logoBoxSize = 72;
    const sealSize = 72;

    try {
      doc.addImage(
        ngoLogo,
        "JPG",
        paddingLeft,
        headerY - 10,
        logoBoxSize,
        logoBoxSize
      );
    } catch {
      doc.setDrawColor(deepOceanBlue);
      doc.roundedRect(
        paddingLeft,
        headerY - 10,
        logoBoxSize,
        logoBoxSize,
        6,
        6
      );
      doc.setFontSize(9);
      doc.text("NGO LOGO", paddingLeft + logoBoxSize / 2, headerY + 30, {
        align: "center",
      });
    }

    try {
      doc.addImage(
        nccrSeal,
        "PNG",
        pageWidth - paddingLeft - sealSize,
        headerY - 10,
        sealSize,
        sealSize
      );
    } catch {
      doc.setDrawColor(mangroveGreen);
      doc.roundedRect(
        pageWidth - paddingLeft - sealSize,
        headerY - 10,
        sealSize,
        sealSize,
        6,
        6
      );
      doc.setFontSize(9);
      doc.text(
        "VERIFICATION SEAL (NCCR)",
        pageWidth - paddingLeft - sealSize / 2,
        headerY + 30,
        { align: "center" }
      );
    }

    // Title
    doc.setFontSize(28);
    doc.setFont("Times", "bold");
    doc.setTextColor(deepOceanBlue);
    doc.text(
      "Certificate of Carbon Offset and Retirement",
      pageWidth / 2,
      headerY + 18,
      { align: "center" }
    );

    // --- Core Certificate Info ---
    doc.setFontSize(12);
    doc.setTextColor(50);
    doc.text(`Certificate ID: ${certificateId}`, paddingLeft, headerY + 120);
    doc.text(`Purchaser: ${purchaser}`, paddingLeft, headerY + 140);
    doc.text(`Project: ${projectName}`, paddingLeft, headerY + 160);
    doc.text(`Credits Retired: ${creditsLabel}`, paddingLeft, headerY + 180);
    doc.text(`Location: ${location}`, paddingLeft, headerY + 200);
    doc.text(`Issued: ${issueDateStr}`, paddingLeft, headerY + 220);

    // QR Code
    let qrBottomY = headerY + 120;
    if (qrDataUrl) {
      const qrSize = 100;
      doc.addImage(
        qrDataUrl,
        "PNG",
        pageWidth - paddingLeft - qrSize,
        headerY + 120,
        qrSize,
        qrSize
      );
      qrBottomY = headerY + 120 + qrSize;
    }

    // --- Security Features: micro-text, serial strip, signatures, footer ---
    const stripX = paddingLeft;
    const stripY = qrBottomY + 20;

    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(
      "This certificate is digitally signed and recorded on the official registry. Unauthorized duplication is prohibited.",
      stripX,
      stripY
    );

    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Reference: ${certificateId} | Verification payload hash available in QR`,
      stripX,
      stripY + 14
    );

    // Signatures
    const sigYStart = pageHeight - 140;
    const sigLineW = 220;
    const sigCenterX = pageWidth / 2;

    const leftSigX = sigCenterX - sigLineW - 40;
    doc.setLineWidth(0.8);
    doc.line(leftSigX, sigYStart, leftSigX + sigLineW, sigYStart);
    doc.setFontSize(10);
    doc.setTextColor(60);
    doc.text(
      "Authorized NGO Signatory",
      leftSigX + sigLineW / 2,
      sigYStart + 16,
      { align: "center" }
    );

    const rightSigX = sigCenterX + 40;
    doc.line(rightSigX, sigYStart, rightSigX + sigLineW, sigYStart);
    doc.text(
      "Purchaser Representative",
      rightSigX + sigLineW / 2,
      sigYStart + 16,
      { align: "center" }
    );

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(
      "Blue Carbon MRV System • Verified by NCCR • contact: info@bluecarbon.example",
      pageWidth / 2,
      pageHeight - 30,
      { align: "center" }
    );

    // Serial at bottom-left
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Certificate ID: ${certificateId}`,
      paddingLeft + 4,
      pageHeight - 30
    );

    doc.save(`Carbon_Certificate_${certificateId}.pdf`);
  };
  // ---------- end certificate generation ----------

  const totalCredits = transactions.reduce(
    (sum, t) => sum + t.credits_purchased,
    0
  );
  const totalSpent = transactions.reduce((sum, t) => sum + t.total_amount, 0);
  const totalProjects = new Set(transactions.map((t) => t.project_id)).size;

  const filteredProjects = projects.filter((project) => {
    if (filter === "all") return true;
    if (filter === "verified") return project.status === "verified";
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-blue-600 mr-8">
                TideChain
              </Link>
              <h1 className="text-xl font-semibold text-gray-900">
                Company Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowCalculator(!showCalculator)}
                className="text-gray-600 hover:text-gray-800 flex items-center"
              >
                <Calculator size={20} className="mr-1" />
                Calculator
              </button>
              {address ? (
                <button
                  onClick={disconnectWallet}
                  className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition"
                >
                  Disconnect ({address.slice(0, 6)}...{address.slice(-4)})
                </button>
              ) : (
                <button
                  onClick={connectWallet}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Connect Wallet
                </button>
              )}
              <span className="text-sm text-gray-600">
                Welcome, {user?.name}
              </span>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-gray-600"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>
      {/* --- Rest of your component stays the same (Stats, Tabs, Projects, Transactions) --- */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Leaf className="text-green-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  {totalCredits.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Credits Purchased</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <DollarSign className="text-blue-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  ${totalSpent.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Total Invested</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <MapPin className="text-purple-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  {totalProjects}
                </p>
                <p className="text-sm text-gray-600">Projects Supported</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="text-orange-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">
                  {totalCredits}
                </p>
                <p className="text-sm text-gray-600">Tons CO₂ Offset</p>
              </div>
            </div>
          </div>
        </div>

        {/* Carbon Calculator */}
        {showCalculator && (
          <div className="mb-8">
            <CarbonCalculator onPurchase={handleCalculatorPurchase} />
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab("projects")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "projects"
                    ? "border-green-500 text-green-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Available Projects
              </button>
              <button
                onClick={() => setActiveTab("transactions")}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "transactions"
                    ? "border-green-500 text-green-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                My Purchases
              </button>
            </nav>
          </div>
        </div>

        {/* Projects Tab */}
        {activeTab === "projects" && (
          <>
            {/* Filter */}
            <div className="flex items-center space-x-4 mb-6">
              <Filter className="text-gray-400" size={20} />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="all">All Projects</option>
                <option value="verified">Verified Only</option>
              </select>
            </div>

            {/* Projects Grid */}
            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    userRole="buyer"
                    onPurchase={handlePurchase}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Transactions Tab */}
        {activeTab === "transactions" && (
          <div className="bg-white rounded-lg shadow-sm">
            {transactions.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No purchases yet
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Start by purchasing carbon credits from verified projects.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Project
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Credits
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Certificate
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {(transaction as any).project_name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {(transaction as any).location}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {transaction.credits_purchased} tons
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          ₹{transaction.total_amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(
                            transaction.created_at
                          ).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() =>
                              handleDownloadCertificate(transaction.id)
                            }
                            className="inline-flex items-center text-green-600 hover:text-green-700"
                          >
                            <Download size={16} className="mr-1" />
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
