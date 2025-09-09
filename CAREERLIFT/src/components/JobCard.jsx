const JobCard = ({ job }) => {
  const navigate = useNavigate();

  return (
    <Card
      sx={{
        mb: 2,
        cursor: "pointer",
        "&:hover": { boxShadow: 4 },
      }}
      onClick={() => navigate(`/member/jobs/${job.id}`)}
    >
      <CardContent>
        <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
          <Avatar
            src={
              job.entrepriseImage
                ? `http://localhost:5000${job.entrepriseImage}`
                : ""
            }
            sx={{ width: 56, height: 56, mr: 2 }}
          >
            <BusinessIcon />
          </Avatar>
          <Box>
            <Typography variant="h6">{job.titre}</Typography>
            <Typography color="text.secondary">{job.entrepriseName}</Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
          <Chip label={job.typeContrat} size="small" color="primary" />
          <Chip
            label={job.localisation}
            size="small"
            icon={<LocationIcon fontSize="small" />}
          />
        </Box>

        <Typography variant="body2" sx={{ mb: 1 }}>
          {job.description.substring(0, 150)}...
        </Typography>

        <Typography variant="caption" color="text.secondary">
          Posted: {new Date(job.datePublication).toLocaleDateString()}
        </Typography>
      </CardContent>
    </Card>
  );
};
