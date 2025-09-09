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
  Chat as ChatIcon,
  PostAdd as PostAddIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  Mail as MailIcon,
  Description as DescriptionIcon,
  Logout as LogoutIcon,
  Edit as EditIcon,
  KeyboardArrowDown as ArrowDownIcon,
  SmartToy as AIIcon,
  Business as BusinessIcon,
  Work as WorkIcon,
  Group as GroupIcon,
} from "@mui/icons-material";

const EntrepriseLayout = ({ onLogout }) => {
  const [entrepriseData, setEntrepriseData] = useState(null);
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
    if (path.includes("post-job")) return "Post Job";
    if (path.includes("job-offers")) return "Job Offers";
    if (path.includes("applications")) return "Applications";
    if (path.includes("messages")) return "Messages";
    if (path.includes("cv-tester")) return "CV Tester";
    if (path.includes("profile")) return "Profile";
    return "AI Business Platform";
  };

  useEffect(() => {
    const fetchEntrepriseData = async () => {
      try {
        const token = localStorage.getItem("token");
        const decoded = jwtDecode(token);
        const userId = decoded.userId;

        const response = await fetch(
          `http://localhost:5000/api/entreprise/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch entreprise data");
        }

        const data = await response.json();
        setEntrepriseData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEntrepriseData();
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
    localStorage.removeItem("entrepriseChatMessages");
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
            entrepriseData.imageProfil
              ? `http://localhost:5000${entrepriseData.imageProfil}`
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
          {entrepriseData.fullname}
        </Typography>
        <Chip
          icon={<BusinessIcon sx={{ fontSize: 16 }} />}
          label="Enterprise"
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
          {
            icon: <AIIcon />,
            text: "AI Assistant",
            path: "/entreprise/chatbot",
          },
          {
            icon: <PostAddIcon />,
            text: "Post Job",
            path: "/entreprise/job-offers",
          },
          {
            icon: <GroupIcon />,
            text: "Applications",
            path: "/entreprise/applications",
          },
          {
            icon: <DescriptionIcon />,
            text: "CV Analyzer",
            path: "/entreprise/cv-tester",
          },
          {
            icon: <MailIcon />,
            text: "Messages",
            path: "/entreprise/messages",
          },
          {
            icon: <PersonIcon />,
            text: "Profile",
            path: "/entreprise/profile",
          },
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
                {entrepriseData.email}
              </Typography>
              <Chip
                icon={<BusinessIcon sx={{ fontSize: 14 }} />}
                label="Enterprise"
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
                entrepriseData.imageProfil
                  ? `http://localhost:5000${entrepriseData.imageProfil}`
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
              to="/entreprise/profile"
              onClick={handleMenuClose}
            >
              <PersonIcon />
              Profile
            </MenuItem>
            <MenuItem
              component={Link}
              to="/entreprise/profile/edit"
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
        <Outlet context={entrepriseData} />
      </Box>
    </Box>
  );
};

export default EntrepriseLayout;
