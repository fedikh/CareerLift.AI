import React, { useState, useEffect } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box,
  Divider,
  Menu,
  MenuItem,
  Chip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  Mail as MailIcon,
  Logout as LogoutIcon,
  Edit as EditIcon,
  KeyboardArrowDown as ArrowDownIcon,
  SmartToy as AIIcon,
  Assignment as AssignmentIcon,
  AutoAwesome as AutoAwesomeIcon,
} from "@mui/icons-material";

const MemberLayout = ({ onLogout }) => {
  const [memberData, setMemberData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Get current page name for AppBar title
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes("chatbot")) return "AI Assistant";
    if (path.includes("ai-tools")) return "AI Tools";
    if (path.includes("cvtester")) return "Resume Analyzer";
    if (path.includes("jobsearch")) return "Job Search";
    if (path.includes("messages")) return "Messages";
    if (path.includes("profile")) return "Profile";
    if (path.includes("roadmapgenerater")) return "Career Roadmap";
    if (path.includes("interview-ai")) return "AI Interview Simulator";
    if (path.includes("applications")) return "My Applications";
    return "AI Career Platform";
  };

  useEffect(() => {
    const fetchMemberData = async () => {
      try {
        const token = localStorage.getItem("token");
        const decoded = jwtDecode(token);
        const userId = decoded.userId;

        const response = await fetch(
          `http://localhost:5000/api/member/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch member data");
        }

        const data = await response.json();
        setMemberData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMemberData();
  }, []);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    onLogout();
    localStorage.removeItem("chatMessages");
    navigate("/");
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;
  if (error)
    return <div className="text-center py-8 text-red-500">Error: {error}</div>;

  const drawer = (
    <Box
      sx={{
        height: "100%",
        background: "#004080",
        color: "white",
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "1px",
          background:
            "linear-gradient(90deg, transparent, rgba(66, 220, 255, 0.5), transparent)",
        },
      }}
    >
      {/* Futuristic Header */}
      <Box
        sx={{
          p: 3,
          textAlign: "center",
          background: "#004080",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(66, 220, 255, 0.2)",
          position: "relative",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: -20,
            right: -20,
            width: 80,
            height: 80,
            background:
              "radial-gradient(circle, rgba(66, 220, 255, 0.3) 0%, transparent 70%)",
            borderRadius: "50%",
          }}
        />
        <Avatar
          src={
            memberData.imageProfil
              ? `http://localhost:5000${memberData.imageProfil}`
              : ""
          }
          sx={{
            width: 80,
            height: 80,
            margin: "0 auto",
            border: "2px solid rgba(66, 220, 255, 0.5)",
            boxShadow: "0 0 20px rgba(66, 220, 255, 0.3)",
            background: "linear-gradient(135deg, #0a0a0a, #1a1a2e)",
          }}
        />
        <Typography
          variant="h6"
          sx={{
            mt: 2,
            fontWeight: 600,
            background: "white",
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {memberData.fullname}
        </Typography>
        <Chip
          icon={<PersonIcon sx={{ fontSize: 16 }} />}
          label="Member"
          size="small"
          sx={{
            mt: 1,
            background: "rgba(66, 220, 255, 0.1)",
            color: "#42dcff",
            border: "1px solid rgba(66, 220, 255, 0.3)",
            fontWeight: 500,
          }}
        />
      </Box>

      {/* Navigation List */}
      <List sx={{ p: 2 }}>
        {[
          { icon: <AIIcon />, text: "AI Assistant", path: "/member/chatbot" },
          {
            icon: <AutoAwesomeIcon />,
            text: "AI Tools",
            path: "/member/ai-tools",
          },
          {
            icon: <SearchIcon />,
            text: "Job Search",
            path: "/member/jobsearch",
          },
          {
            icon: <AssignmentIcon />,
            text: "Applications",
            path: "/member/applications",
          },
          { icon: <MailIcon />, text: "Messages", path: "/member/messages" },
          { icon: <PersonIcon />, text: "Profile", path: "/member/profile" },
        ].map((item) => (
          <ListItem
            key={item.text}
            button
            component={Link}
            to={item.path}
            sx={{
              borderRadius: 2,
              mb: 1,
              background:
                location.pathname === item.path
                  ? "linear-gradient(135deg, rgba(66, 220, 255, 0.2), rgba(66, 135, 255, 0.1))"
                  : "transparent",
              border:
                location.pathname === item.path
                  ? "1px solid rgba(66, 220, 255, 0.3)"
                  : "1px solid transparent",
              "&:hover": {
                background:
                  "linear-gradient(135deg, rgba(66, 220, 255, 0.1), rgba(66, 135, 255, 0.05))",
                border: "1px solid rgba(66, 220, 255, 0.2)",
                transform: "translateX(4px)",
                transition: "all 0.2s ease",
              },
            }}
          >
            <ListItemIcon
              sx={{
                color:
                  location.pathname === item.path
                    ? "#42dcff"
                    : "rgba(255,255,255,0.7)",
                minWidth: 40,
              }}
            >
              {item.icon}
            </ListItemIcon>
            <ListItemText
              primary={item.text}
              sx={{
                "& .MuiTypography-root": {
                  fontWeight: location.pathname === item.path ? 600 : 400,
                  color:
                    location.pathname === item.path
                      ? "#42dcff"
                      : "rgba(255,255,255,0.8)",
                  fontSize: "0.95rem",
                },
              }}
            />
          </ListItem>
        ))}
      </List>

      {/* Logout Section */}
      <Box
        sx={{
          p: 2,
          mt: "auto",
          position: "absolute",
          bottom: 0,
          width: "100%",
        }}
      >
        <Divider sx={{ borderColor: "rgba(255,255,255,0.1)", mb: 2 }} />
        <ListItem
          button
          onClick={handleLogout}
          sx={{
            borderRadius: 2,
            background: "rgba(255, 80, 80, 0.1)",
            border: "1px solid rgba(255, 80, 80, 0.2)",
            "&:hover": {
              background: "rgba(255, 80, 80, 0.2)",
              border: "1px solid rgba(255, 80, 80, 0.3)",
              transform: "translateX(4px)",
              transition: "all 0.2s ease",
            },
          }}
        >
          <ListItemIcon sx={{ color: "rgba(255, 80, 80, 0.8)", minWidth: 40 }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText
            primary="Logout"
            sx={{
              "& .MuiTypography-root": {
                color: "rgba(255, 80, 80, 0.9)",
                fontWeight: 500,
              },
            }}
          />
        </ListItem>
      </Box>

      {/* Futuristic Decorative Elements */}
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "1px",
          background:
            "linear-gradient(90deg, transparent, rgba(66, 220, 255, 0.3), transparent)",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          top: "50%",
          right: -40,
          width: 80,
          height: 80,
          background:
            "radial-gradient(circle, rgba(66, 220, 255, 0.1) 0%, transparent 70%)",
          borderRadius: "50%",
        }}
      />
    </Box>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - 240px)` },
          ml: { sm: `240px` },
          backgroundColor: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(10px)",
          color: "#1a1a2e",
          boxShadow: "0 1px 4px 0 rgba(0,0,0,0.05)",
          borderBottom: "1px solid rgba(66, 133, 244, 0.1)",
        }}
      >
        <Toolbar sx={{ minHeight: "64px" }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: "none" }, color: "#4285f4" }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{
              flexGrow: 1,
              color: "#4285f4",
              fontWeight: 600,
              fontSize: "1.125rem",
              letterSpacing: "0.02em",
            }}
          >
            {getPageTitle()}
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              cursor: "pointer",
              px: 1.5,
              py: 0.5,
              borderRadius: 1,
              "&:hover": {
                backgroundColor: "rgba(66, 133, 244, 0.08)",
              },
            }}
            onClick={handleMenuOpen}
          >
            <Box sx={{ textAlign: "right", mr: 1 }}>
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 500,
                  fontSize: "0.875rem",
                  lineHeight: 1.5,
                  color: "rgba(26, 26, 46, 0.8)",
                }}
              >
                {memberData.email}
              </Typography>
              <Chip
                icon={<PersonIcon sx={{ fontSize: 16 }} />}
                label="Member"
                size="small"
                sx={{
                  height: "20px",
                  fontSize: "0.6875rem",
                  fontWeight: 600,
                  backgroundColor: "rgba(66, 133, 244, 0.1)",
                  color: "#4285f4",
                  border: "1px solid rgba(66, 133, 244, 0.2)",
                }}
              />
            </Box>
            <Avatar
              src={
                memberData.imageProfil
                  ? `http://localhost:5000${memberData.imageProfil}`
                  : ""
              }
              sx={{
                width: 36,
                height: 36,
                border: "1px solid rgba(66, 133, 244, 0.2)",
              }}
            />
            <ArrowDownIcon sx={{ color: "#4285f4", fontSize: "1rem" }} />
          </Box>
          <Menu
            id="user-menu"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            PaperProps={{
              elevation: 1,
              sx: {
                mt: 1.5,
                minWidth: 200,
                borderRadius: "8px",
                background: "rgba(255, 255, 255, 0.98)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(66, 133, 244, 0.2)",
                color: "#1a1a2e",
                "& .MuiMenuItem-root": {
                  px: 2,
                  py: 1,
                  fontSize: "0.875rem",
                  "&:hover": {
                    background: "rgba(66, 133, 244, 0.08)",
                  },
                },
                "& .MuiSvgIcon-root": {
                  fontSize: "1.125rem",
                  mr: 1.5,
                  color: "#4285f4",
                },
              },
            }}
          >
            <MenuItem
              component={Link}
              to="/member/profile"
              onClick={handleMenuClose}
            >
              <PersonIcon />
              Profile
            </MenuItem>
            <MenuItem
              component={Link}
              to="/member/profile/edit"
              onClick={handleMenuClose}
            >
              <EditIcon />
              Edit Profile
            </MenuItem>
            <Divider sx={{ my: 0.5, borderColor: "rgba(26, 26, 46, 0.1)" }} />
            <MenuItem onClick={handleLogout}>
              <LogoutIcon />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: 240 }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: 240,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: 240,
              borderRight: "none",
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - 240px)` },
          background: "linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%)",
          minHeight: "100vh",
        }}
      >
        <Toolbar />
        <Outlet context={memberData} />
      </Box>
    </Box>
  );
};

export default MemberLayout;
