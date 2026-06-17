import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "@/components/shell/AppShell";
import { SurveyShell } from "@/components/survey/SurveyShell";
import { UnauthOnly } from "@/components/auth/UnauthOnly";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { RequireAdmin } from "@/components/auth/RequireAdmin";

import HomePage from "@/routes/HomePage";
import BrowsePage from "@/routes/BrowsePage";
import CategoriesIndex from "@/routes/CategoriesIndex";
import CategoryPage from "@/routes/CategoryPage";
import ProductPage from "@/routes/ProductPage";

import SurveyStep1 from "@/routes/survey/Step1";
import SurveyStep2 from "@/routes/survey/Step2";
import SurveyStep3 from "@/routes/survey/Step3";
import SurveyStep4 from "@/routes/survey/Step4";
import SurveyCompute from "@/routes/survey/ComputePage";

import AuthGate from "@/routes/auth/AuthGate";
import LoginPage from "@/routes/auth/LoginPage";
import SignupPage from "@/routes/auth/SignupPage";

import ProfilePage from "@/routes/account/ProfilePage";
import ChangePasswordPage from "@/routes/account/ChangePasswordPage";
import HistoryPage from "@/routes/account/HistoryPage";

import AdminUsersPage from "@/routes/admin/AdminUsersPage";
import AdminProductsPage from "@/routes/admin/AdminProductsPage";

import ResultsPage from "@/routes/ResultsPage";

import MethodologyPage from "@/routes/MethodologyPage";
import AboutPage from "@/routes/AboutPage";
import HowWeEarnTrust from "@/routes/HowWeEarnTrust";
import DisclosuresIndex from "@/routes/DisclosuresIndex";
import PrivacyPage from "@/routes/PrivacyPage";
import FaqPage from "@/routes/FaqPage";

import ExitPage from "@/routes/ExitPage";
import NotFoundPage from "@/routes/NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },

      { path: "browse", element: <BrowsePage /> },

      {
        path: "categories",
        children: [
          { index: true, element: <CategoriesIndex /> },
          { path: ":slug", element: <CategoryPage /> },
        ],
      },

      { path: "products/:id", element: <ProductPage /> },

      {
        path: "survey",
        element: <SurveyShell />,
        children: [
          { index: true, element: <Navigate to="step1" replace /> },
          { path: "step1", element: <SurveyStep1 /> },
          { path: "step2", element: <SurveyStep2 /> },
          { path: "step3", element: <SurveyStep3 /> },
          { path: "step4", element: <SurveyStep4 /> },
          { path: "compute", element: <SurveyCompute /> },
        ],
      },

      {
        path: "auth",
        children: [
          {
            path: "gate",
            element: (
              <UnauthOnly>
                <AuthGate />
              </UnauthOnly>
            ),
          },
          {
            path: "login",
            element: (
              <UnauthOnly>
                <LoginPage />
              </UnauthOnly>
            ),
          },
          {
            path: "signup",
            element: (
              <UnauthOnly>
                <SignupPage />
              </UnauthOnly>
            ),
          },
        ],
      },

      { path: "results/:recommendationId", element: <ResultsPage /> },

      {
        path: "account",
        children: [
          {
            index: true,
            element: (
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            ),
          },
          {
            path: "change-password",
            element: (
              <RequireAuth>
                <ChangePasswordPage />
              </RequireAuth>
            ),
          },
          {
            path: "history",
            element: (
              <RequireAuth>
                <HistoryPage />
              </RequireAuth>
            ),
          },
        ],
      },

      {
        path: "admin",
        children: [
          {
            index: true,
            element: (
              <RequireAdmin>
                <AdminUsersPage />
              </RequireAdmin>
            ),
          },
          {
            path: "products",
            element: (
              <RequireAdmin>
                <AdminProductsPage />
              </RequireAdmin>
            ),
          },
        ],
      },

      { path: "methodology", element: <MethodologyPage /> },
      { path: "about", element: <AboutPage /> },
      { path: "about-trust/how-we-earn-trust", element: <HowWeEarnTrust /> },
      {
        path: "disclosures",
        children: [
          { index: true, element: <DisclosuresIndex /> },
          { path: "privacy", element: <PrivacyPage /> },
        ],
      },
      { path: "faq", element: <FaqPage /> },

      { path: "exit", element: <ExitPage /> },

      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
