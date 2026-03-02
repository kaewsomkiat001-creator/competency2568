-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: db
-- Generation Time: Feb 26, 2026 at 03:37 AM
-- Server version: 8.0.45
-- PHP Version: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `skills_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `assignments`
--

CREATE TABLE `assignments` (
  `id` bigint UNSIGNED NOT NULL,
  `period_id` bigint UNSIGNED NOT NULL,
  `evaluator_id` bigint UNSIGNED NOT NULL,
  `evaluatee_id` bigint UNSIGNED NOT NULL,
  `dept_id` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('draft','submitted','done') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'draft',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `assignments`
--

INSERT INTO `assignments` (`id`, `period_id`, `evaluator_id`, `evaluatee_id`, `dept_id`, `created_at`, `status`, `updated_at`) VALUES
(1, 1, 3, 4, 1, '2026-02-12 03:40:33', 'submitted', '2026-02-15 09:36:02'),
(2, 1, 2, 5, 2, '2026-02-12 03:40:33', 'submitted', '2026-02-15 01:36:59'),
(3, 1, 3, 6, 4, '2026-02-12 03:40:33', 'submitted', '2026-02-25 09:27:47'),
(6, 1, 3, 1, 1, '2026-02-13 08:41:27', 'draft', '2026-02-15 01:02:39'),
(7, 1, 2, 4, 1, '2026-02-13 09:39:30', 'submitted', '2026-02-15 01:05:38'),
(8, 15, 3, 6, NULL, '2026-02-25 13:24:21', 'submitted', '2026-02-25 13:26:51');

-- --------------------------------------------------------

--
-- Table structure for table `attachments`
--

CREATE TABLE `attachments` (
  `id` bigint UNSIGNED NOT NULL,
  `period_id` bigint UNSIGNED NOT NULL,
  `evaluatee_id` bigint UNSIGNED NOT NULL,
  `indicator_id` bigint UNSIGNED NOT NULL,
  `evidence_type_id` int NOT NULL,
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `size_bytes` int UNSIGNED NOT NULL,
  `storage_path` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `admin_note` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by` bigint UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `note` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `attachments`
--

INSERT INTO `attachments` (`id`, `period_id`, `evaluatee_id`, `indicator_id`, `evidence_type_id`, `file_name`, `mime_type`, `size_bytes`, `storage_path`, `status`, `admin_note`, `reviewed_at`, `reviewed_by`, `created_at`, `note`) VALUES
(1, 1, 4, 1, 1, 'lesson_plan_it01_2568.pdf', 'application/pdf', 523000, '/var/lib/evaluation/uploads/2568/t.it01/lesson_plan_it01_2568.pdf', 'approved', NULL, NULL, NULL, '2026-02-12 03:40:33', NULL),
(2, 1, 4, 2, 2, 'media_samples_it01.zip', 'application/zip', 2048576, '/var/lib/evaluation/uploads/2568/t.it01/media_samples_it01.zip', 'approved', NULL, NULL, NULL, '2026-02-12 03:40:33', NULL),
(3, 1, 5, 15, 1, 'บทที่ 2 (1).pdf', 'application/pdf', 226348, '/app/uploads/1/5/1770973149005_______2__1_.pdf', 'approved', NULL, NULL, NULL, '2026-02-13 08:59:09', NULL),
(4, 1, 6, 1, 1, 'lesson_plan_it01_2568.pdf', 'application/pdf', 36, '/app/uploads/1/6/1771941084513_lesson_plan_it01_2568.pdf', 'approved', NULL, NULL, NULL, '2026-02-24 13:51:24', NULL),
(6, 15, 6, 2, 2, '1.png', 'image/png', 163502, '/app/uploads/15/6/1771942077089_1.png', 'approved', NULL, NULL, NULL, '2026-02-24 14:07:57', NULL),
(8, 14, 6, 1, 1, 'lesson_plan_it01_2568.pdf', 'application/pdf', 36, '/app/uploads/14/6/1771944147027_lesson_plan_it01_2568.pdf', 'approved', NULL, NULL, NULL, '2026-02-24 14:42:27', NULL),
(9, 1, 6, 15, 1, 'play.png', 'image/png', 37477, '/app/uploads/1/6/1771945126810_play.png', 'approved', NULL, '2026-02-24 15:01:22', 1, '2026-02-24 14:58:46', NULL),
(10, 14, 6, 2, 2, 'à¹à¸à¹à¹à¸à¹à¸¥à¹à¸§ - à¸ªà¹à¸à¸à¸²à¸à¸à¸à¸à¸µà¹ 4.pdf', 'application/pdf', 765151, '/app/uploads/14/6/1771945218420_____________________________-___________________________________4.pdf', 'rejected', 'ไม่ผ่านเว้ย', '2026-02-24 15:01:07', 1, '2026-02-24 15:00:18', NULL),
(11, 14, 6, 2, 2, 'ChatGPT Image 23 à¸¡.à¸. 2569 19_42_58.png', 'image/png', 248500, '/app/uploads/14/6/1771951229395_ChatGPT_Image_23____.___._2569_19_42_58.png', 'approved', NULL, '2026-02-24 16:40:46', 1, '2026-02-24 16:40:29', NULL),
(12, 1, 5, 3, 3, 'à¸à¸à¹à¸à¸¡.png', 'image/png', 1331385, '/app/uploads/1/5/1772011279217________________.png', 'approved', NULL, '2026-02-25 09:21:46', 1, '2026-02-25 09:21:19', NULL),
(13, 14, 5, 2, 2, 'à¸à¸à¸à¸´.png', 'image/png', 542022, '/app/uploads/14/5/1772011509311_____________.png', 'approved', NULL, '2026-02-25 09:25:22', 1, '2026-02-25 09:25:09', NULL),
(14, 1, 5, 6, 6, 'à¸à¸²à¸¢à¸­à¸²à¸à¸±à¸¢ à¹à¸§à¸µà¸¢à¹à¸¢à¸µà¸¢à¸à¸¹à¹.pdf', 'application/pdf', 576274, '/app/uploads/1/5/1772019037513___________________________________________________________.pdf', 'approved', NULL, '2026-02-25 11:30:51', 1, '2026-02-25 11:30:37', NULL),
(15, 2, 5, 1, 1, 'à¸à¸²à¸¢à¸­à¸²à¸à¸±à¸¢ à¹à¸§à¸µà¸¢à¹à¸¢à¸µà¸¢à¸à¸¹à¹.pdf', 'application/pdf', 576274, '/app/uploads/2/5/1772019314606___________________________________________________________.pdf', 'approved', NULL, '2026-02-25 11:35:29', 1, '2026-02-25 11:35:14', NULL),
(16, 14, 6, 2, 2, 'ChatGPT Image 25 à¸.à¸. 2569 19_32_07.png', 'image/png', 1897656, '/app/uploads/14/6/1772025955182_ChatGPT_Image_25____.___._2569_19_32_07.png', 'approved', NULL, '2026-02-25 13:26:07', 1, '2026-02-25 13:25:55', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` int NOT NULL,
  `code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_id` int NOT NULL,
  `org_group_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `code`, `name_th`, `category_id`, `org_group_id`) VALUES
(1, 'IT', 'แผนกวิชาเทคโนโลยีสารสนเทศ', 8, 1),
(2, 'ME', 'แผนกวิชาเครื่องกล', 1, 1),
(3, 'EL', 'แผนกวิชาอิเล็กทรอนิกส์', 1, 1),
(4, 'ACC', 'แผนกวิชาการบัญชี', 2, 1),
(5, 'MKT', 'แผนกวิชาการตลาด', 2, 1);

-- --------------------------------------------------------

--
-- Table structure for table `dept_fields`
--

CREATE TABLE `dept_fields` (
  `dept_id` int NOT NULL,
  `field_code` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `dept_fields`
--

INSERT INTO `dept_fields` (`dept_id`, `field_code`) VALUES
(2, '20101'),
(3, '20105'),
(4, '20201'),
(5, '20202'),
(1, '21901'),
(1, '21903');

-- --------------------------------------------------------

--
-- Table structure for table `evaluation_periods`
--

CREATE TABLE `evaluation_periods` (
  `id` bigint UNSIGNED NOT NULL,
  `code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `buddhist_year` int NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evaluation_periods`
--

INSERT INTO `evaluation_periods` (`id`, `code`, `name_th`, `buddhist_year`, `start_date`, `end_date`, `is_active`, `created_at`) VALUES
(1, 'Y2568', 'การประเมินครูประจำปี 2568', 2568, '2025-10-01', '2026-09-30', 1, '2026-02-12 03:40:33'),
(2, 'PERIOD-2569', 'รอบสอบผ่าน', 2569, '2026-01-01', '2026-03-31', 1, '2026-02-13 02:55:11'),
(14, 'PERIOD-2569-1770952658620', 'รอบสอบผ่าน', 2569, '2026-01-01', '2026-03-31', 1, '2026-02-13 03:17:38'),
(15, 'PERIOD-2569-1770952834429', 'รอบสอบผ่าน', 2569, '2026-01-01', '2026-03-31', 1, '2026-02-13 03:20:34');

-- --------------------------------------------------------

--
-- Table structure for table `evaluation_results`
--

CREATE TABLE `evaluation_results` (
  `id` bigint UNSIGNED NOT NULL,
  `period_id` bigint UNSIGNED NOT NULL,
  `evaluatee_id` bigint UNSIGNED NOT NULL,
  `evaluator_id` bigint UNSIGNED NOT NULL,
  `topic_id` bigint UNSIGNED NOT NULL,
  `indicator_id` bigint UNSIGNED NOT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `value_yes_no` tinyint(1) DEFAULT NULL,
  `notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `status` enum('draft','submitted') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evaluation_results`
--

INSERT INTO `evaluation_results` (`id`, `period_id`, `evaluatee_id`, `evaluator_id`, `topic_id`, `indicator_id`, `score`, `value_yes_no`, `notes`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 4, 3, 1, 2, 4.00, NULL, 'สื่อการสอนครบถ้วน เหมาะกับผู้เรียน', 'submitted', '2026-02-12 03:40:33', '2026-02-25 09:27:24'),
(3, 1, 4, 2, 1, 1, 4.00, NULL, NULL, 'submitted', '2026-02-15 00:56:57', '2026-02-15 00:56:57'),
(4, 1, 4, 2, 1, 2, 4.00, NULL, NULL, 'submitted', '2026-02-15 00:56:57', '2026-02-24 16:42:14'),
(5, 1, 4, 2, 1, 3, 4.00, NULL, NULL, 'submitted', '2026-02-15 00:56:57', '2026-02-15 00:56:57'),
(6, 1, 4, 2, 1, 4, 4.00, NULL, NULL, 'submitted', '2026-02-15 00:56:57', '2026-02-24 16:42:14'),
(7, 1, 4, 2, 1, 5, 4.00, NULL, NULL, 'submitted', '2026-02-15 00:56:57', '2026-02-24 16:42:14'),
(8, 1, 4, 2, 1, 1, 2.00, NULL, NULL, 'submitted', '2026-02-15 01:00:12', '2026-02-15 01:00:12'),
(9, 1, 4, 2, 1, 1, 2.00, NULL, NULL, 'submitted', '2026-02-15 01:03:05', '2026-02-15 01:03:05'),
(10, 1, 4, 2, 1, 2, 1.00, NULL, NULL, 'submitted', '2026-02-15 01:03:05', '2026-02-15 01:03:05'),
(11, 1, 4, 2, 1, 3, 3.00, NULL, NULL, 'submitted', '2026-02-15 01:03:05', '2026-02-15 01:03:05'),
(12, 1, 4, 2, 1, 4, 3.00, NULL, NULL, 'submitted', '2026-02-15 01:03:05', '2026-02-15 01:03:05'),
(13, 1, 4, 2, 1, 5, 3.00, NULL, NULL, 'submitted', '2026-02-15 01:03:05', '2026-02-15 01:03:05'),
(14, 1, 4, 2, 1, 1, 0.00, NULL, NULL, 'submitted', '2026-02-15 01:05:38', '2026-02-15 01:05:38'),
(15, 1, 4, 2, 1, 2, 0.00, NULL, NULL, 'submitted', '2026-02-15 01:05:38', '2026-02-15 01:05:38'),
(16, 1, 4, 2, 1, 3, 0.00, NULL, NULL, 'submitted', '2026-02-15 01:05:38', '2026-02-15 01:05:38'),
(17, 1, 4, 2, 1, 4, 0.00, NULL, NULL, 'submitted', '2026-02-15 01:05:38', '2026-02-15 01:05:38'),
(18, 1, 4, 2, 1, 5, 0.00, NULL, NULL, 'submitted', '2026-02-15 01:05:38', '2026-02-15 01:05:38'),
(27, 1, 5, 2, 2, 6, 4.00, NULL, NULL, 'submitted', '2026-02-15 02:22:32', '2026-02-15 02:22:32'),
(28, 1, 5, 2, 2, 7, 3.00, NULL, NULL, 'submitted', '2026-02-15 02:22:32', '2026-02-15 02:22:32'),
(29, 1, 5, 2, 2, 8, 4.00, NULL, NULL, 'submitted', '2026-02-15 02:22:32', '2026-02-15 02:22:32'),
(30, 1, 5, 2, 2, 9, 3.00, NULL, NULL, 'submitted', '2026-02-15 02:22:32', '2026-02-15 02:22:32'),
(31, 1, 4, 3, 1, 1, 3.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:24'),
(32, 1, 4, 3, 1, 3, 3.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:24'),
(33, 1, 4, 3, 1, 4, 3.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:24'),
(34, 1, 4, 3, 1, 5, 3.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:24'),
(35, 1, 4, 3, 2, 6, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(36, 1, 4, 3, 2, 7, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(37, 1, 4, 3, 2, 8, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(38, 1, 4, 3, 2, 9, 3.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(39, 1, 4, 3, 3, 10, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(40, 1, 4, 3, 3, 11, 2.00, NULL, 'มีการทำผิดด้วย', 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(41, 1, 4, 3, 3, 12, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(42, 1, 4, 3, 3, 13, 2.00, NULL, 'แก้ไข้ให้ดี', 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(43, 1, 4, 3, 3, 14, 2.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(44, 1, 4, 3, 4, 15, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(45, 1, 4, 3, 4, 16, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(46, 1, 4, 3, 4, 17, 4.00, NULL, NULL, 'submitted', '2026-02-15 09:36:02', '2026-02-25 09:27:00'),
(47, 1, 4, 2, 2, 6, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(48, 1, 4, 2, 2, 7, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(49, 1, 4, 2, 2, 8, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(50, 1, 4, 2, 2, 9, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(51, 1, 4, 2, 3, 10, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(52, 1, 4, 2, 3, 11, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(53, 1, 4, 2, 3, 12, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(54, 1, 4, 2, 3, 13, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(55, 1, 4, 2, 3, 14, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(56, 1, 4, 2, 4, 15, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(57, 1, 4, 2, 4, 16, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(58, 1, 4, 2, 4, 17, 4.00, NULL, NULL, 'submitted', '2026-02-24 16:42:14', '2026-02-24 16:42:14'),
(59, 1, 5, 2, 1, 1, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(60, 1, 5, 2, 1, 2, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(61, 1, 5, 2, 1, 3, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(62, 1, 5, 2, 1, 4, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(63, 1, 5, 2, 1, 5, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(64, 1, 5, 2, 3, 10, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 11:31:49'),
(65, 1, 5, 2, 3, 11, 3.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 11:31:49'),
(66, 1, 5, 2, 3, 12, 2.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 11:31:49'),
(67, 1, 5, 2, 3, 13, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 11:31:49'),
(68, 1, 5, 2, 3, 14, 2.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 11:31:49'),
(69, 1, 5, 2, 4, 15, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:23:17'),
(70, 1, 5, 2, 4, 16, 2.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(71, 1, 5, 2, 4, 17, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:22:56', '2026-02-25 09:22:56'),
(72, 1, 6, 3, 1, 1, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(73, 1, 6, 3, 1, 2, 4.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(74, 1, 6, 3, 1, 3, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(75, 1, 6, 3, 1, 4, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(76, 1, 6, 3, 1, 5, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(77, 1, 6, 3, 2, 6, 0.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(78, 1, 6, 3, 2, 7, 0.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(79, 1, 6, 3, 2, 8, 0.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(80, 1, 6, 3, 2, 9, 0.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(81, 1, 6, 3, 3, 10, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(82, 1, 6, 3, 3, 11, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(83, 1, 6, 3, 3, 12, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(84, 1, 6, 3, 3, 13, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(85, 1, 6, 3, 3, 14, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(86, 1, 6, 3, 4, 15, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(87, 1, 6, 3, 4, 16, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(88, 1, 6, 3, 4, 17, 1.00, NULL, NULL, 'submitted', '2026-02-25 09:27:47', '2026-02-25 09:27:47'),
(89, 15, 6, 3, 1, 1, 1.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(90, 15, 6, 3, 1, 2, 2.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(91, 15, 6, 3, 1, 3, 1.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(92, 15, 6, 3, 1, 4, 1.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(93, 15, 6, 3, 1, 5, 2.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(94, 15, 6, 3, 2, 6, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(95, 15, 6, 3, 2, 7, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(96, 15, 6, 3, 2, 8, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(97, 15, 6, 3, 2, 9, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(98, 15, 6, 3, 3, 10, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(99, 15, 6, 3, 3, 11, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(100, 15, 6, 3, 3, 12, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(101, 15, 6, 3, 3, 13, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:50', '2026-02-25 13:26:50'),
(102, 15, 6, 3, 3, 14, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:51', '2026-02-25 13:26:51'),
(103, 15, 6, 3, 4, 15, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:51', '2026-02-25 13:26:51'),
(104, 15, 6, 3, 4, 16, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:51', '2026-02-25 13:26:51'),
(105, 15, 6, 3, 4, 17, 0.00, NULL, NULL, 'submitted', '2026-02-25 13:26:51', '2026-02-25 13:26:51');

-- --------------------------------------------------------

--
-- Table structure for table `evaluation_topics`
--

CREATE TABLE `evaluation_topics` (
  `id` bigint UNSIGNED NOT NULL,
  `code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `weight` decimal(5,2) NOT NULL DEFAULT '0.00',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evaluation_topics`
--

INSERT INTO `evaluation_topics` (`id`, `code`, `title_th`, `description`, `weight`, `active`, `created_at`) VALUES
(1, 'TOP1', 'การจัดการเรียนการสอน', 'คุณภาพการวางแผนการสอน สื่อการสอน การวัดผล และผลสัมฤทธิ์ของผู้เรียน', 0.30, 1, '2026-02-12 03:40:33'),
(2, 'TOP2', 'การบริหารจัดการชั้นเรียน', 'การจัดบรรยากาศ กฎระเบียบ การดูแล/ให้คำปรึกษา และกิจกรรมส่งเสริม', 0.20, 1, '2026-02-12 03:40:33'),
(3, 'TOP3', 'การพัฒนาตนเองและพัฒนาวิชาชีพ', 'การอบรม/สัมมนา งานวิจัย แผนพัฒนาตนเอง และการประเมินตนเอง', 0.30, 1, '2026-02-12 03:40:33'),
(4, 'TOP4', 'ด้านอื่นๆ (PA/ผลงาน/จรรยาบรรณ)', 'ผลงานตามหน้าที่ จรรยาบรรณ และแบบประเมิน PA', 0.20, 1, '2026-02-12 03:40:33');

-- --------------------------------------------------------

--
-- Table structure for table `evidence_types`
--

CREATE TABLE `evidence_types` (
  `id` int NOT NULL,
  `code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `evidence_types`
--

INSERT INTO `evidence_types` (`id`, `code`, `name_th`, `description`) VALUES
(1, 'E-PLAN', 'แผนการจัดการเรียนรู้', 'แผนการสอนตามมาตรฐาน/ตัวชี้วัด'),
(2, 'E-MEDIA', 'สื่อการเรียนรู้', 'ใบงาน/แบบฝึก/มัลติมีเดีย'),
(3, 'E-ASSESS', 'หลักฐานการวัดและประเมินผล', 'ข้อสอบ/รูบริก/บันทึกคะแนน'),
(4, 'E-REFLECT', 'บันทึกหลังการสอน', 'สรุปผล-ข้อเสนอแนะ-ปรับปรุง'),
(5, 'E-STUWORK', 'ผลงานนักเรียน', 'ชิ้นงาน/แฟ้มสะสมผลงาน'),
(6, 'E-CHART', 'แผนภูมิ/กฎ/ตารางเวร', 'เอกสารการจัดชั้นเรียน'),
(7, 'E-HOMEVISIT', 'บันทึกการเยี่ยมบ้าน', 'หลักฐานการเยี่ยมบ้าน/ประสานผู้ปกครอง'),
(8, 'E-COUNSEL', 'บันทึกการให้คำปรึกษา', 'แบบบันทึก/รายงานกรณี'),
(9, 'E-ACT', 'โครงการ/กิจกรรม', 'เอกสาร/ภาพกิจกรรม/รายงานผล'),
(10, 'E-CERT', 'เกียรติบัตร/วุฒิบัตร', 'เอกสารการอบรม/สัมมนา'),
(11, 'E-RESEARCH', 'งานวิจัย/บทความ', 'เอกสารวิชาการ/นำเสนอผลงาน'),
(12, 'E-IDP', 'แผนพัฒนาตนเอง', 'เอกสารเป้าหมาย/แผนพัฒนา'),
(13, 'E-SELFASSESS', 'ผลการประเมินตนเอง', 'แบบฟอร์มประเมินตนเอง'),
(14, 'E-PA', 'แบบประเมิน PA', 'เอกสารข้อตกลงฯ'),
(15, 'E-WORK', 'ผลงานตามหน้าที่', 'หลักฐานผลงาน/รายงาน'),
(16, 'E-ETHICS', 'จรรยาบรรณวิชาชีพ', 'หลักฐานการปฏิบัติตามจรรยาบรรณ');

-- --------------------------------------------------------

--
-- Table structure for table `indicators`
--

CREATE TABLE `indicators` (
  `id` bigint UNSIGNED NOT NULL,
  `topic_id` bigint UNSIGNED NOT NULL,
  `code` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `type` enum('score_1_4','yes_no','file_url') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'score_1_4',
  `weight` decimal(5,2) NOT NULL DEFAULT '1.00',
  `min_score` tinyint NOT NULL DEFAULT '1',
  `max_score` tinyint NOT NULL DEFAULT '4',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `indicators`
--

INSERT INTO `indicators` (`id`, `topic_id`, `code`, `name_th`, `description`, `type`, `weight`, `min_score`, `max_score`, `active`, `created_at`) VALUES
(1, 1, 'T1-PLAN', 'แผนการจัดการเรียนรู้', 'แผนการสอนสอดคล้องมาตรฐานและตัวชี้วัด', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(2, 1, 'T1-MEDIA', 'สื่อการเรียนรู้', 'ใบงาน/แบบฝึก/มัลติมีเดียเหมาะสมกับผู้เรียน', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(3, 1, 'T1-ASSESS', 'หลักฐานการวัดและประเมินผล', 'ข้อสอบ/รูบริก/ชิ้นงาน/บันทึกคะแนน', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(4, 1, 'T1-REFLECT', 'บันทึกหลังการสอน', 'สะท้อนผลและการปรับปรุงแผนการสอน', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(5, 1, 'T1-STUWORK', 'ผลงานนักเรียน', 'ชิ้นงานแสดงความรู้/ทักษะ/คุณลักษณะ', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(6, 2, 'T2-CHART', 'แผนภูมิ/ตาราง', 'แผนผังที่นั่ง กฎห้องเรียน ตารางเวร', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(7, 2, 'T2-HOMEVISIT', 'บันทึกการเยี่ยมบ้าน', 'ร่วมมือผู้ปกครอง/ประสานเครือข่าย', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(8, 2, 'T2-COUNSEL', 'บันทึกการให้คำปรึกษา', 'ช่วยเหลือนักเรียนเป็นรายบุคคล/กลุ่ม', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(9, 2, 'T2-ACT', 'โครงการ/กิจกรรม', 'กิจกรรมส่งเสริมการเรียนรู้และคุณลักษณะ', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(10, 3, 'T3-CERT', 'เกียรติบัตร/วุฒิบัตร', 'การอบรม/สัมมนา/ศึกษาดูงาน', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(11, 3, 'T3-RESEARCH', 'เอกสาร/งานวิจัย', 'วิจัยในชั้นเรียน/ตีพิมพ์/นำเสนอวิชาการ', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(12, 3, 'T3-IDP', 'แผนพัฒนาตนเอง', 'เป้าหมาย/แนวทางพัฒนาตามสายงาน', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(13, 3, 'T3-SELFASSESS', 'ผลการประเมินตนเอง', 'แบบประเมินตนเองตามแบบของสถานศึกษา', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(14, 3, 'T3-SCHOOLPART', 'มีส่วนร่วมกิจกรรมโรงเรียน', 'เข้าร่วมประชุม/กิจกรรมวันสำคัญ/โครงการ', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(15, 4, 'T4-PA', 'แบบประเมิน PA', 'แบบข้อตกลงในการพัฒนางาน (PA)', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(16, 4, 'T4-WORK', 'ผลงานที่เกิดจากหน้าที่', 'ผลงานตามภาระงานที่ได้รับมอบหมาย', 'score_1_4', 1.00, 1, 4, 1, '2026-02-12 03:40:33'),
(17, 4, 'T4-ETHICS', 'จรรยาบรรณวิชาชีพ', 'หลักฐานการปฏิบัติตามจรรยาบรรณครู', 'yes_no', 1.00, 1, 4, 1, '2026-02-12 03:40:33');

-- --------------------------------------------------------

--
-- Table structure for table `indicator_evidence`
--

CREATE TABLE `indicator_evidence` (
  `indicator_id` bigint UNSIGNED NOT NULL,
  `evidence_type_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `indicator_evidence`
--

INSERT INTO `indicator_evidence` (`indicator_id`, `evidence_type_id`) VALUES
(1, 1),
(15, 1),
(2, 2),
(3, 3),
(4, 4),
(5, 5),
(6, 6),
(7, 7),
(8, 8),
(9, 9),
(14, 9),
(10, 10),
(11, 11),
(12, 12),
(13, 13),
(15, 14),
(16, 15),
(17, 16);

-- --------------------------------------------------------

--
-- Table structure for table `org_groups`
--

CREATE TABLE `org_groups` (
  `id` int NOT NULL,
  `code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `org_groups`
--

INSERT INTO `org_groups` (`id`, `code`, `name_th`) VALUES
(1, 'ACD', 'ฝ่ายวิชาการ'),
(2, 'STD', 'ฝ่ายพัฒนากิจการนักเรียนนักศึกษา'),
(3, 'FIN', 'ฝ่ายบริหารทรัพยากร'),
(4, 'PLA', 'ฝ่ายแผนงานและความร่วมมือ');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint UNSIGNED NOT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('admin','evaluator','evaluatee') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('active','disabled') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `department_id` int DEFAULT NULL,
  `org_group_id` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `name_th`, `role`, `status`, `department_id`, `org_group_id`, `created_at`, `updated_at`) VALUES
(1, 'admin@ccollege.ac.th', '$2b$10$f6g9QMzpdIjzUyckEbFLIeuSRKEGJdNSu.TZ3tmegQ5ioSop02og6', 'ผู้ดูแลระบบ', 'admin', 'active', 1, 1, '2026-02-12 03:40:33', '2026-02-12 03:40:33'),
(2, 'eva.me@ccollege.ac.th', '$2b$10$ycxCewoT/qjuiZiDb7hfP.aGEnWZu8rMF3UzRO6QgxgIO7lKLsRSm', 'กรรมการประเมินเครื่องกล', 'evaluator', 'active', 2, 1, '2026-02-12 03:40:33', '2026-02-12 03:40:33'),
(3, 'eva.it@ccollege.ac.th', '$2b$10$rCg8BVUQSVs51Hb/fwctneQcBfIE0RL5dVRm1bcX5CPyGKyRAxFoe', 'กรรมการประเมินไอที', 'evaluator', 'active', 1, 1, '2026-02-12 03:40:33', '2026-02-12 03:40:33'),
(4, 't.it01@ccollege.ac.th', '$2b$10$V0GTPQ/2Ap5r0nzE49FjfOW7xmXuSPQ8m7P81jwKrFFltwCvBXTsy', 'ครูไอที 01', 'evaluatee', 'active', 1, 1, '2026-02-12 03:40:33', '2026-02-12 03:40:33'),
(5, 't.me01@ccollege.ac.th', '$2b$10$gkmAZQmS5GjA3cgHAzZgN.HZzaH4gKeuTkeJnNoAEFT2OyczRibuC', 'ครูเครื่องกล 01', 'evaluatee', 'active', 2, 1, '2026-02-12 03:40:33', '2026-02-12 03:40:33'),
(6, 't.acc01@ccollege.ac.th', '$2b$10$zmvQZjvow/x0Q4cInbsvlOmUiQb4dNQijjNGwpmy/2UQZrTLdUWoi', 'ครูบัญชี 01', 'evaluatee', 'active', 4, 1, '2026-02-12 03:40:33', '2026-02-24 14:43:17'),
(7, 'test1@test.com', '$2b$10$jAN33i039gLPFLLE7SpWM.IrtATTGi7TdAZtzPoXbi8qVWlRAXCu6', 'Test User', 'admin', 'active', NULL, NULL, '2026-02-12 04:47:04', '2026-02-12 04:49:37'),
(8, 'gsgsgagagag@gmail.com', '$2b$10$wJK/1hadbaW2C1b7U/RjBucrCPus08mKc/goNdW2I3Z6uEFe9u.Cy', 'MNNAA', 'evaluatee', 'active', NULL, NULL, '2026-02-13 12:46:37', '2026-02-13 12:46:37');

-- --------------------------------------------------------

--
-- Table structure for table `vocational_categories`
--

CREATE TABLE `vocational_categories` (
  `id` int NOT NULL,
  `code` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `vocational_categories`
--

INSERT INTO `vocational_categories` (`id`, `code`, `name_th`, `created_at`) VALUES
(1, 'CAT01', 'อุตสาหกรรม', '2026-02-12 03:40:32'),
(2, 'CAT02', 'บริหารธุรกิจ', '2026-02-12 03:40:32'),
(3, 'CAT03', 'ศิลปกรรมและเศรษฐกิจสร้างสรรค์', '2026-02-12 03:40:32'),
(4, 'CAT04', 'คหกรรม', '2026-02-12 03:40:32'),
(5, 'CAT05', 'เกษตรกรรมและประมง', '2026-02-12 03:40:32'),
(6, 'CAT06', 'อุตสาหกรรมท่องเที่ยว', '2026-02-12 03:40:32'),
(7, 'CAT07', 'อุตสาหกรรมแฟชั่นและสิ่งทอ', '2026-02-12 03:40:32'),
(8, 'CAT08', 'อุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ', '2026-02-12 03:40:32'),
(9, 'CAT09', 'โลจิสติกส์', '2026-02-12 03:40:32'),
(10, 'CAT10', 'อุตสาหกรรมสุขภาพและความงาม', '2026-02-12 03:40:32'),
(11, 'CAT11', 'อุตสาหกรรมบันเทิง', '2026-02-12 03:40:32');

-- --------------------------------------------------------

--
-- Table structure for table `vocational_fields`
--

CREATE TABLE `vocational_fields` (
  `code` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_th` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `vocational_fields`
--

INSERT INTO `vocational_fields` (`code`, `name_th`, `category_id`) VALUES
('20101', 'ช่างยนต์', 1),
('20102', 'ช่างกลโรงงาน', 1),
('20103', 'ช่างเชื่อมโลหะ', 1),
('20104', 'ช่างไฟฟ้ากำลัง', 1),
('20105', 'อิเล็กทรอนิกส์', 1),
('20127', 'เมคคาทรอนิกส์และหุ่นยนต์', 1),
('20201', 'การบัญชี', 2),
('20202', 'การตลาด', 2),
('20216', 'การจัดการสำนักงานดิจิทัล', 2),
('20406', 'คหกรรมศาสตร์', 4),
('20701', 'การโรงแรม', 6),
('20702', 'การท่องเที่ยว', 6),
('21302', 'การจัดการงานบริการสถานพยาบาล', 10),
('21303', 'ธุรกิจการกีฬา', 10),
('21305', 'ธุรกิจเสริมสวย', 10),
('21401', 'โลจิสติกส์', 9),
('21504', 'อาหารและโภชนาการ', 4),
('21602', 'การออกแบบ', 3),
('21606', 'การถ่ายภาพและมัลติมีเดีย', 3),
('21619', 'ออกแบบนิเทศศิลป์', 3),
('21701', 'เกษตรศาสตร์', 5),
('21709', 'นวัตกรรมเกษตร', 5),
('21715', 'ประมง', 5),
('21801', 'เทคโนโลยีสิ่งทอ', 7),
('21802', 'เคมีสิ่งทอ', 7),
('21803', 'เทคโนโลยีเครื่องนุ่งห่ม', 7),
('21804', 'แฟชั่นและสิ่งทอ', 4),
('21901', 'เทคโนโลยีสารสนเทศ', 8),
('21903', 'คอมพิวเตอร์โปรแกรมเมอร์', 8),
('21906', 'เทคโนโลยีปัญญาประดิษฐ์', 8),
('21907', 'เทคโนโลยีโลกเสมือนจริง', 8),
('21910', 'เทคโนโลยีธุรกิจดิจิทัล', 2),
('22001', 'อุตสาหกรรมแสงและเสียง', 11),
('22002', 'อุตสาหกรรมดนตรี', 11);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_evidence_progress`
-- (See below for the actual view)
--
CREATE TABLE `v_evidence_progress` (
`evaluatee_name` varchar(255)
,`dept_name` varchar(255)
,`buddhist_year` int
,`topic_title` varchar(255)
,`indicator_code` varchar(40)
,`indicator_name` varchar(255)
,`files_uploaded` bigint
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `assignments`
--
ALTER TABLE `assignments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_asg` (`period_id`,`evaluator_id`,`evaluatee_id`),
  ADD KEY `fk_asg_dept` (`dept_id`),
  ADD KEY `idx_asg_evalr` (`evaluator_id`,`period_id`),
  ADD KEY `idx_asg_evale` (`evaluatee_id`,`period_id`);

--
-- Indexes for table `attachments`
--
ALTER TABLE `attachments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_att_period` (`period_id`),
  ADD KEY `fk_att_ind` (`indicator_id`),
  ADD KEY `fk_att_evtype` (`evidence_type_id`),
  ADD KEY `idx_attach_evale` (`evaluatee_id`,`period_id`);

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `fk_dept_cat` (`category_id`),
  ADD KEY `fk_dept_org` (`org_group_id`);

--
-- Indexes for table `dept_fields`
--
ALTER TABLE `dept_fields`
  ADD PRIMARY KEY (`dept_id`,`field_code`),
  ADD KEY `fk_df_field` (`field_code`);

--
-- Indexes for table `evaluation_periods`
--
ALTER TABLE `evaluation_periods`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `evaluation_results`
--
ALTER TABLE `evaluation_results`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_res_period` (`period_id`),
  ADD KEY `fk_res_evalr` (`evaluator_id`),
  ADD KEY `fk_res_topic` (`topic_id`),
  ADD KEY `idx_results_evale` (`evaluatee_id`,`period_id`),
  ADD KEY `idx_results_indicator` (`indicator_id`);

--
-- Indexes for table `evaluation_topics`
--
ALTER TABLE `evaluation_topics`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `evidence_types`
--
ALTER TABLE `evidence_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `indicators`
--
ALTER TABLE `indicators`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `idx_ind_topic` (`topic_id`);

--
-- Indexes for table `indicator_evidence`
--
ALTER TABLE `indicator_evidence`
  ADD PRIMARY KEY (`indicator_id`,`evidence_type_id`),
  ADD KEY `fk_ie_ev` (`evidence_type_id`);

--
-- Indexes for table `org_groups`
--
ALTER TABLE `org_groups`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_users_org` (`org_group_id`),
  ADD KEY `idx_users_dept` (`department_id`);

--
-- Indexes for table `vocational_categories`
--
ALTER TABLE `vocational_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `vocational_fields`
--
ALTER TABLE `vocational_fields`
  ADD PRIMARY KEY (`code`),
  ADD KEY `fk_vf_cat` (`category_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `assignments`
--
ALTER TABLE `assignments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `attachments`
--
ALTER TABLE `attachments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `departments`
--
ALTER TABLE `departments`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `evaluation_periods`
--
ALTER TABLE `evaluation_periods`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `evaluation_results`
--
ALTER TABLE `evaluation_results`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=106;

--
-- AUTO_INCREMENT for table `evaluation_topics`
--
ALTER TABLE `evaluation_topics`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `evidence_types`
--
ALTER TABLE `evidence_types`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `indicators`
--
ALTER TABLE `indicators`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `org_groups`
--
ALTER TABLE `org_groups`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `vocational_categories`
--
ALTER TABLE `vocational_categories`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

-- --------------------------------------------------------

--
-- Structure for view `v_evidence_progress`
--
DROP TABLE IF EXISTS `v_evidence_progress`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_evidence_progress`  AS SELECT `u`.`name_th` AS `evaluatee_name`, `d`.`name_th` AS `dept_name`, `p`.`buddhist_year` AS `buddhist_year`, `t`.`title_th` AS `topic_title`, `i`.`code` AS `indicator_code`, `i`.`name_th` AS `indicator_name`, count(`a`.`id`) AS `files_uploaded` FROM ((((((`users` `u` join `departments` `d` on((`d`.`id` = `u`.`department_id`))) join `assignments` `s` on((`s`.`evaluatee_id` = `u`.`id`))) join `evaluation_periods` `p` on(((`p`.`id` = `s`.`period_id`) and (`p`.`is_active` = 1)))) join `indicators` `i` on((1 = 1))) join `evaluation_topics` `t` on((`t`.`id` = `i`.`topic_id`))) left join `attachments` `a` on(((`a`.`indicator_id` = `i`.`id`) and (`a`.`evaluatee_id` = `u`.`id`) and (`a`.`period_id` = `p`.`id`)))) WHERE (`u`.`role` = 'evaluatee') GROUP BY `u`.`name_th`, `d`.`name_th`, `p`.`buddhist_year`, `t`.`title_th`, `i`.`code`, `i`.`name_th` ORDER BY `u`.`name_th` ASC, `t`.`title_th` ASC, `i`.`code` ASC ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `assignments`
--
ALTER TABLE `assignments`
  ADD CONSTRAINT `fk_asg_dept` FOREIGN KEY (`dept_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_asg_evale` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_asg_evalr` FOREIGN KEY (`evaluator_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_asg_period` FOREIGN KEY (`period_id`) REFERENCES `evaluation_periods` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `attachments`
--
ALTER TABLE `attachments`
  ADD CONSTRAINT `fk_att_evale` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_att_evtype` FOREIGN KEY (`evidence_type_id`) REFERENCES `evidence_types` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_att_ind` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_att_period` FOREIGN KEY (`period_id`) REFERENCES `evaluation_periods` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `departments`
--
ALTER TABLE `departments`
  ADD CONSTRAINT `fk_dept_cat` FOREIGN KEY (`category_id`) REFERENCES `vocational_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_dept_org` FOREIGN KEY (`org_group_id`) REFERENCES `org_groups` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `dept_fields`
--
ALTER TABLE `dept_fields`
  ADD CONSTRAINT `fk_df_dept` FOREIGN KEY (`dept_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_df_field` FOREIGN KEY (`field_code`) REFERENCES `vocational_fields` (`code`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `evaluation_results`
--
ALTER TABLE `evaluation_results`
  ADD CONSTRAINT `fk_res_evale` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_res_evalr` FOREIGN KEY (`evaluator_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_res_ind` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_res_period` FOREIGN KEY (`period_id`) REFERENCES `evaluation_periods` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_res_topic` FOREIGN KEY (`topic_id`) REFERENCES `evaluation_topics` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `indicators`
--
ALTER TABLE `indicators`
  ADD CONSTRAINT `fk_ind_topic` FOREIGN KEY (`topic_id`) REFERENCES `evaluation_topics` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `indicator_evidence`
--
ALTER TABLE `indicator_evidence`
  ADD CONSTRAINT `fk_ie_ev` FOREIGN KEY (`evidence_type_id`) REFERENCES `evidence_types` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ie_ind` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_dept` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_org` FOREIGN KEY (`org_group_id`) REFERENCES `org_groups` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `vocational_fields`
--
ALTER TABLE `vocational_fields`
  ADD CONSTRAINT `fk_vf_cat` FOREIGN KEY (`category_id`) REFERENCES `vocational_categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
